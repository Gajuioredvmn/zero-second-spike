import {openTrack,tick as roadTick,onPlay,gamePlan,tally,earn} from './road.js';
import {seePromise,startPromise} from './people.js';
import {checkpoint,finishSet,matchBall,openSeries,recordPoint,restoreGame,resumeOf,resultLine,setLabel,setOptions} from './series.js';
import {interval,pickFormat,showEnds} from './series-view.js';
import { beginService, rememberPoint, servicePause } from './serve-routines.js';
import { Touch } from './touch.js';
import { keepArms } from './elbow.js';
import { finishPat, finishTeams } from './team.js';
// Ties everything together: loading, screens, input, and turning match events into film.
import * as THREE from './vendor/three.module.min.js';
import { TEAMS, RIVALS, PLAYERS, OPTION_NAME, NET, G, BALL_R, byTeam, was } from './config.js';
import { Match, BEAT } from './sim.js';
import { Smash } from './smash.js';
import { Focus } from './focus.js';
import { loadModel, Character, shared, detail } from './figure.js';
import { LOOKS, lookOf, kitOf, styleOf, isLibero, dropPrints } from './looks.js';
import { Animator } from './anim.js';
import { loadMotion } from './motion.js';
import { Arena, BallView } from './arena.js';
import { loadCrowd } from './stands.js';
import { clearScene } from './props.js';
import { Staff, loadStaff, shared_ as staffView } from './staff.js';
import { FX } from './fx.js';
import { stripCover, FramePace } from './lens.js';
import { Director, PANEL } from './camera.js';
import { Sound } from './audio.js';
import { Replay } from './replay.js';
import { RushInk } from './rush.js';
import { Ghosts, Streaks, Brush } from './drama.js';
import { Skids } from './skid.js';
import { Film } from './film.js';
import { cardOf } from './own.js';
import { Referee } from './referee.js';
import { Arts, LOOK } from './arts.js';
import { Heat } from './heat.js';
import { Bond, GIFT, GIFT_L, HEART } from './bond.js';
import { Growth, HOME, foeGrowth } from './growth.js';
import { Home } from './home.js';
import { Creator, readDraft } from './creator.js';
import { join, dress, fresh } from './career.js';
import { Locker, gainRow } from './locker.js';
import { Squad, Board, card } from './squad.js';
import { Huddle } from './huddle.js';
import { face, refreshFaces, setMine } from './faces.js';
import { studio } from './studio.js';
import { cleanEdit, edited } from './sculpt.js';
import { Comic } from './comic.js';
import { Encore } from './afterfilm.js';
import { filmId } from './closings.js';
import { Cinema } from './cinema.js';
import { STORIES, EVENTS } from './stories.js';
import { League, LeaguePage, INK } from './league.js';
import { Drill, DRILLS, medalOf } from './drill.js';
import { Street, GOALS } from './street.js';
import { StreetArena, NOSTAFF } from './streetarena.js';
import { strikeForce,pointSpeeds } from './ricochet.js';
import { SETS as trainingSets } from './fashion.js';
import { stylePlayer, matchGear, changeFit } from './accessories.js';
import { World } from './walk.js';
import { reportCard } from './citybook.js';
import {encounter,levelLabel} from './match-level.js';
import { Scorebook } from './pro.js';
import { PointBook } from './pointbook.js';
import { reviewButton } from './pointview.js';
import { Box } from './seasonstats.js';
import { Tale, streetPage } from './tale.js';
import { STREET } from './streetfolk.js';
import { Album, Book, Booth, photos, crew } from './album.js';
import { snap, strike, lens } from './snap.js';

const $ = id => document.getElementById(id), stage = $('stage'), clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = new URLSearchParams(location.search), DEV = Q.has('dev');
const save = (() => { let d = { won: {}, lv: 'easy', tut: {}, snd: 1, mus: 1 }; try { d = { ...d, ...JSON.parse(localStorage.getItem('zerospike') || '{}') }; } catch (e) {} return { d, put() { try { localStorage.setItem('zerospike', JSON.stringify(d)); return true; } catch (e) { return false; } } }; })();

const bond = new Bond(save), squad = new Squad(save), book = new Book(save), growth = new Growth(save); let V_ = null; // V_: whoever is standing in the album
const renderer = (() => { const o = { canvas: $('gl'), antialias: true, stencil: true, powerPreference: 'high-performance', preserveDrawingBuffer: DEV }; let bad; for (const q of [{}, { powerPreference: 'default' }, { powerPreference: 'default', antialias: false }]) try { return new THREE.WebGLRenderer({ ...o, ...q }); } catch (e) { bad = e; } throw bad; })(); /* some phones refuse the finer settings */ renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.info.autoReset = false;
const cam = new THREE.PerspectiveCamera(44, 1.7, .08, 90), snd = new Sound(); let T_ = null, W = 1, H = 1, inset = 0, scale = 1, pr = Math.min(devicePixelRatio || 1, 2.25), G_ = null, paused = false, screen = 'load';

function resize() {
  // One portrait court. Keep touch, projection and the HUD in the same coordinates
  // when the browser is wider than a phone or a keyboard covers part of the stage.
  const iw=innerWidth, ih=innerHeight;
  if (W>1 && iw===resize.lastW && ih<resize.lastH*.8 && document.activeElement?.matches('input:not([type=range]),textarea')) return;
  resize.lastW=iw;resize.lastH=ih;
  scale=Math.min(1,ih/590,iw/310);
  H=Math.round(ih/scale); W=Math.min(Math.round(iw/scale),Math.round(H*.65));
  inset=(iw-W*scale)*.5;
  Object.assign(stage.style,{width:W+'px',height:H+'px',left:inset+'px',transform:scale===1?'none':'scale('+scale+')'});
  renderer.setPixelRatio(pr); renderer.setSize(W,H,false);
  cam.aspect=W/H;cam.updateProjectionMatrix();shared.uRes.value.set(W*pr,H*pr);shared.uDpr.value=pr;
  if(G_)G_.fx.resize(W,H); if(T_?.ready&&!G_)T_.resize(W,H);
}
addEventListener('resize', resize);
addEventListener('focusout',e=>{if(e.target.matches?.('input:not([type=range]),textarea'))requestAnimationFrame(()=>{if(resize.lastH!==innerHeight)resize();});});
const toStage=e=>[(e.clientX-inset)/scale,e.clientY/scale];
let home = null; const show = id => { if (id) touch.hide(); if (id === 'title' && home) { home.show(); if (screen !== 'title') { const T = $('title').classList; T.remove('in'); requestAnimationFrame(() => T.add('in')); } } for (const s of ['title', 'studio', 'pick', 'lg', 'grow', 'prac', 'dres', 'album', 'card', 'six', 'huddle', 'comic', 'how', 'pause', 'res', 'load', 'vs', 'town', 'make']) $(s).classList.toggle('hide', s !== id); screen = id || 'play'; $('hud').classList.toggle('hide', !!id && id !== 'vs'); if (id && id !== 'pause' && id !== 'how') { $('hud').classList.remove('drill', 'street'); $('dr').classList.add('hide'); $('tGoal').classList.add('hide'); } };

// ---------------- loading ----------------
const figure = async (key, team) => new Character(await loadModel(styleOf(key)), lookOf(key), kitOf(team, PLAYERS[key], isLibero(team, key)), { height: PLAYERS[key].h });
async function preload(ids, onP) { const jobs = [loadMotion(), loadCrowd()]; if (ids.length > 1) jobs.push(loadModel('ref', 'body_polo'), loadStaff(ids[1], squad.off())); for (const id of ids) for (const k of [...new Set([...TEAMS[id].six, TEAMS[id].libero, ...(ids.length > 1 && TEAMS[id].bench || [])])]) jobs.push(loadModel(styleOf(k))); let n = 0; await Promise.all(jobs.map(j => j.then(() => onP && onP(++n / jobs.length)))); }

// the living title picture
// she herself in front of the hall, with two of her team behind her. The town is built once and stays
function getWorld() { return world || (world = new World({ $, snd, renderer, cam, size: () => [W, H], figure, outfit:(w,playing)=>{ if(joinedTeam)stylePlayer(w.c,w.k,save,playing); }, at: toStage, act: (g, t) => tale.t.act(g, t), saw: g => tale.t.saw(g), warn:t=>tale.t?.toast([t]) })); }
async function stand(view, team) { const w = getWorld(), me = save.d.me; if (!PLAYERS.me) dress(me || draft); cam.clearViewOffset(); if (w.us) w.leave(); const trio = joinedTeam && view === 'title' ? ['me', ...TEAMS.gale.six.filter(k => k !== 'me').slice(0, 2)] : ['me']; w.view = view; await w.enter({ trio, at: [9.6, 14.6], yaw: .12 }); w.view = view; w.us.forEach((q, i) => { if (!i) return; const offset=Math.min(.88,Math.max(.565,W/H*1.51))*(i===1?-1:1), back=i===1?.94:1.25;
    q.p.x=9.6+offset*Math.cos(.12)-back*Math.sin(.12);
    q.p.z=14.6-offset*Math.sin(.12)-back*Math.cos(.12); w.rest(q,i===1?.38:-.11); }); w.mode = 'walk'; w.on = true; w.cut = true; }
let joinedTeam = false;
async function titleOn() { if (G_) return; await stand('title'); }
function titleOff() { cam.clearViewOffset(); if (world?.view) { world.view = null; if (world.us) world.leave(); } }
const TINT = byTeam({ gale: ['#ff5436', '#fff'], iron: ['#f0ab00', '#fff'], bolt: ['#7447e8', '#fff'], tide:['#087881','#fff'], beat:['#df4524','#fff'], pine:['#226037','#fff'], flare:['#2352dc','#fff'], crown: ['#c22843', '#fff'] });

// ---------------- one match on screen ----------------
const PM_ = new THREE.Matrix4(), FR_ = new THREE.Frustum(), SP_ = new THREE.Sphere();
class Game {
  constructor(away, o = {}) {
    this.series=openSeries(save.d,away,o,squad);
    this.blockPoints = 0;
    this.pro=(!o.demo&&!o.drill&&joinedTeam&&tale.t&&(o.street||o.saga||!o.league))?tale.t.pro:null;
    if(this.pro){this.logbook=new Scorebook();this.promise=startPromise(save.d.saga);}
    const duelLevel=this.pro?encounter(growth,away,o,save.d.saga?.ch):null;
    if(!o.demo&&!o.drill)this.pointbook=new PointBook();
    if(o.fixture||o.route)this.leagueBook=new Box();
    this.away = away; this.demo = !!o.demo; this.onCourt=!this.demo; this.o = o; this.book = this.demo || o.drill ? null : book; this.pics = []; this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#dff1f8'); this.m = new Match({ away, duelLevel, plan:o.route?gamePlan(o.route.plan,away):null, surface:o.street?.court||'hall', human: this.demo ? null : 0, level: o.level || save.d.lv, know: o.know, target: o.target || 11, cap:o.fixture&&o.final?21:17, seed: o.seed, cal: save.d.cal1 ?? .03, bond: bond.levels, sta: o.sta, ...(this.demo ? {} : { jumpSupport:joinedTeam&&!o.drill?(save.d.me?.sculpt?.tension||0)/100:0, six: o.fixture?.six||o.route?.six||squad.six, turn: squad.turn, form: squad.form, ...(o.drill ? {} : { up: this.pro?this.pro.up(growth):growth.up(), foeUp: foeGrowth(o.season || 0) }), ...(o.street ? { six: o.street.us, foeSix: o.street.them, foeUp: o.street.up || null, turn: 0 } : {}) }), ...setOptions(this.series) }); this.xp = {}; this.nice = {}; this.m.bodies = q => { const c=this.ch.get(q); return c?.matchPose ?? c?.wp; }; if (o.drill) this.dr = new Drill(this.m, o.drill); if (o.street) this.st = new Street(this.m, o.street.goal); if (o.scout) { /* what was found out about them in the town */ const a = this.m.teams[1].ai, n = o.scout; a.adapt *= 1 - .14 * n; a.read += .012 * n; a.smart = Math.max(.1, a.smart - .045 * n); if (this.m.opt.up) this.m.opt.up.film = Math.min(1, (this.m.opt.up.film || 0) + .12 * n); } if (this.demo) this.m.pauseLen = 2.2;
    if(this.pro||o.drill&&o.end)openTrack(this,save.d.saga);
    restoreGame(this);
    this.arena = o.street ? new StreetArena(this.scene, o.street.town, o.street.court, TEAMS.gale, TEAMS[away]) : new Arena(this.scene, TEAMS.gale, TEAMS[away], Arena.hostFor(away, o, league.d, league.plan), this.dr); this.ballV = new BallView(this.scene); this.fx = new FX(this.scene, renderer); this.fx.onCourt=this.onCourt; this.fx.resize(W, H); this.ch = new Map(); this.fx.figs = this.ch; this.an = new Map(); this.lastT = 0; this.ctl = null; this.uiHit = ''; this.tutQ = null; this.slowSnd = 0; this.lips = []; this.tm = []; this.hb = 0; this.acc = 0;
    const mk = this.mark = new THREE.Group(); const rm = (r0, r1, c, seg = 40) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, seg), new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; return m; };
    this.mFoot = rm(.34, .43, 0xffd36b); this.mAim = new THREE.Group(); this.aimO = rm(.40, .52, 0xffffff); this.aimI = rm(0, .10, 0xffffff, 16); this.aimC = [0, 1, 2, 3].map(i => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.09, .26), this.aimO.material); m.rotation.x = -Math.PI / 2; m.rotation.z = i * Math.PI / 2; const a = i * Math.PI / 2; m.position.set(Math.sin(a) * .60, 0, Math.cos(a) * .60); return m; }); this.mAim.add(this.aimO, this.aimI, ...this.aimC); this.mLand = rm(.20, .28, 0xff3b1f); this.mLandIn = rm(0, .07, 0xff3b1f, 12); mk.add(this.mFoot, this.mAim, this.mLand, this.mLandIn); this.film = new Film(this, snd, save.d); this.scene.add(mk); this.swingInk = new RushInk(this.scene); this.ghosts = new Ghosts(this.scene); this.speed = new Streaks(this.scene); this.skids = new Skids(this.scene); { const c = q => { const k = new THREE.Color(q); return [k.r, k.g, k.b]; }, W_ = c('#ffffff'); this.pal = [[W_, W_, W_, c('#ffd23e'), c('#ff5436'), c('#1b2547')], [W_, W_, c(TEAMS[away].col.acc), c(TEAMS[away].col.acc), c(TEAMS[away].col.dark)]]; } this.arts = new Arts(this); for (const x of [this.mFoot, this.mAim, this.mLand, this.mLandIn]) x.visible = false;
    const dl = new THREE.BufferGeometry(); dl.setAttribute('position', new THREE.BufferAttribute(new Float32Array(22 * 18), 3)); this.path = new THREE.Mesh(dl, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide })); this.path.frustumCulled = false; this.path.visible = false; this.path.renderOrder = 6; this.scene.add(this.path);
    // a glint on the ball in the moment it wants to be played
    this.glint = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthTest: false, uniforms: { uA: { value: 0 }, uC: { value: new THREE.Color('#fff') } }, vertexShader: 'varying vec2 vU; void main(){ vU=(uv-.5)*2.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `precision highp float; varying vec2 vU; uniform float uA; uniform vec3 uC; void main(){ vec2 p=abs(vU); float r=length(vU);
      float s=max(0.,1.-r)*(.030/(p.x+.030)+.030/(p.y+.030)); vec2 q=abs(vec2(vU.x+vU.y,vU.x-vU.y)*.7071); s+=max(0.,1.-r*2.1)*(.022/(q.x+.022)+.022/(q.y+.022))*.7;
      float al=clamp(s*1.25-.16,0.,1.); gl_FragColor=vec4(mix(uC,vec3(1.),smoothstep(.35,.9,al)),al*uA); }` })); this.glint.renderOrder = 40; this.glint.visible = false; this.fx.o.add(this.glint);
  }
  later(sec, fn, afterReplay = false) { this.tm.push({ t: sec, fn, afterReplay }); }
  // a photograph for the album: one of every kind is kept (k), and three of them are pasted in when the match is over
  shoot(k, c) { if (this.demo || this.dr || this.repB || this.pics.some(p => p.k === k) && Math.random() < .55) return; this.ph = { k, c }; }
  develop() { const P = this.ph; this.ph = null; const w = W < H ? 380 : 640, h = Math.round(w * H / W), k = document.createElement('canvas'); k.width = w; k.height = h; k.getContext('2d').drawImage(renderer.domElement, 0, 0, w, h); k.toBlob(b => { if (!b) return; const r = new FileReader(); r.onload = () => { P.u = r.result; this.pics = this.pics.filter(q => q.k !== P.k); this.pics.push(P); }; r.readAsDataURL(b); }, 'image/jpeg', .74); }
  // the breath of our six, a bar for each, and a ring that says whose turn it is
  breathUI() { const E = $('staB'), m = this.m; if (this.dr || this.demo) { E.classList.add('hide'); return; } if (performance.now() - (this.brT || 0) < 160) return; this.brT = performance.now(); E.classList.remove('hide'); const L = this.st ? m.teams[0].rot.filter(p => !p.ghost) : m.teams[0].rot; while (E.children.length > L.length) E.lastChild.remove(); L.forEach((p, i) => { let e = E.children[i]; if (!e) { e = document.createElement('span'); e.append(document.createElement('b'), document.createElement('u')); e.lastChild.append(document.createElement('i')); E.append(e); } e.firstChild.textContent = p.d.no; e.lastChild.firstChild.style.width = Math.round(p.sta * 100) + '%'; e.className = (p.key === 'me' ? 'me ' : '') + (p.sta < .25 ? 'lo' : p.sta < .5 ? 'md' : ''); }); }
  // what is left of everybody afterwards
  breath() { const o = {}; for (const tm of [this.m.teams[0]]) for (const p of [...tm.all, ...(tm.off?.values() || [])]) if (PLAYERS[p.key]) o[p.key] = p.sta; return o; }
  keepPics() { const d = new Date().toLocaleDateString('zh-TW'), s = `對${TEAMS[this.away].name}　${this.m.score[0]}：${this.m.score[1]}`; const w = { end: 9, soul: 3 }, L = this.pics.map(p => [(w[p.k] || 0) + Math.random() * 2, p]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(q => q[1]); for (const p of L.reverse()) photos.add({ u: p.u, c: p.c, d: `${d}　${s}` }); }
  quiet() { $('say').classList.add('hide'); this.sayT = 0; }
  pan(p) { const v = V(p.x, p.y || 1, p.z).project(cam); return Math.abs(v.z) > 1 ? 0 : clamp(v.x * .8, -1, 1); }
  // a player and her figure belong together from here on
  join(p, c) { if(joinedTeam&&!this.demo&&(this.o.street||this.o.drill||!this.o.league&&!this.o.saga))stylePlayer(c,p.key,save,true); if(this.o.street?.role==='trial')changeFit(c,{...trainingSets[2][1],topDye:p.team?3:1,hat:0},true); if(p.key==='me'&&this.pro)matchGear(c,this.pro.d.gear.worn); this.arena.lightPlayer?.(c); c.group.visible = true; this.scene.add(c.group); const a = new Animator(c, p); a.onBall = (q,power) => { if (!this.demo) snd.bounce(.29+.53*power, this.pan(q)); };
    a.onPush = (q,power) => { if (!this.demo) snd.s('bump_1',.12+.48*power,{pan:this.pan(q)*.6,rate:1.22-.19*power}); }; a.onStep = (sp, pos) => {
      if (!this.demo && a.runup && !p.air && p===this.m.server && p.act.k==='serve') {
        snd.approach(a.runup.u,this.pan(pos));
        return;
      }
      if (sp > 1.7 && !this.demo) { const q = this.pan(pos); snd.stepS(clamp(.18 + sp * .10, .2, .75), q); if (Math.random() < (sp > 3 ? .22 : .07)) snd.squeak(.8, q); }
      if (sp > 4.6) this.fx.bits.dust(pos.x, pos.z, 1, .35);
    };
    this.ch.set(p, c); this.an.set(p, a); this.all_ = null; if (this.rep) this.rep = new Replay(this.ch); return a; }
  async build() { if (!this.demo) snd.calls.cast(this.m.players); for (const tm of this.m.teams) for (const p of tm.all) this.join(p, this.o.street?.body.get(p.key) || await figure(p.key, tm.id)); { const c = new Character(await loadModel('ref', 'body_polo'), lookOf('ref'), kitOf('ref'), { height: 1.74 }); this.scene.add(c.group); this.ref = new Referee(c); if (this.arena.posts[2]) this.arena.posts[2].also = c.group; } this.staff = this.st || this.dr ? NOSTAFF : await new Staff(this.scene, this.arena).build({ ...TEAMS.gale, off: this.demo ? null : squad.off(this.m.teams[0].rot.map(p=>p.key)) }, TEAMS[this.away]); this.hd = new Huddle(this, { $, show, snd, squad, figure, at: toStage }); if (!this.demo) { this.staff.snd = snd; snd.onLip = (p, lip, at) => { if (!lip || this.gone) return; const q = typeof p === 'string' ? this.m.players.find(a => a.key === p) : p, a = q && this.an.get(q); if (!a) return; if (at > .02) this.lips.push({ a, t: at, lip }); else a.mi.talk(lip); }; } this.smash = new Smash(this); this.focus = new Focus(this); this.rep = new Replay(this.ch); this.dir = new Director(cam, this.m, this.fx, this.ch); this.dir.cutNow = true; const hid = []; this.fx.o.traverse(o => { if (!o.visible) { hid.push(o); o.visible = true; } }); this.scene.traverse(o => { if (!o.visible) { hid.push(o); o.visible = true; } }); // Finish GPU linking before a quick exit can dispose an undrawn program.
    try {
      await Promise.all([
        renderer.compileAsync(this.scene, cam), renderer.compileAsync(this.fx.o, this.fx.cam),
        renderer.compileAsync(this.smash.page, this.smash.pc), renderer.compileAsync(this.focus.page, this.focus.pc)
      ]);
    } finally { for (const o of hid) o.visible = false; }
    if (this.demo) this.dir.shot('orbit', {}, true); if (this.dr) this.hall(); else snd.empty = !!this.st; if (this.st) this.outside(); return this; }
  dispose() { this.gone = true; if (this.st) { this.arena.leave(); for (const c of this.o.street.body.values()) { c.group.removeFromParent(); this.ch.forEach((q, p) => { if (q === c) this.ch.delete(p); }); } } if (!this.demo) { snd.turnBall(null); snd.calls.cast([]); snd.onLip = null; } clearScene(this.scene); this.fx.free(); for (const c of [...this.ch.values(), this.ref.c]) c.free(); for (const k in this.hd.made) this.hd.made[k].then(c => c.free()); this.staff.dispose(); this.smash.dispose(); this.focus.dispose(); dropPrints(this.away); }

  // the four characters fill up like ink rising in a glass
  beatUI() { const m = this.m, B = $('beats').children, q = Math.round(m.heat * 100); if (this.hs === q) return; this.hs = q; for (let i = 0; i < 4; i++) { const v = clamp(m.heat * 4 - i, 0, 1); B[i].style.setProperty('--v', Math.round(v * 100) + '%'); B[i].className = v >= .999 ? 'on' : ''; } $('beats').classList.toggle('hot', m.heat >= .999); }
  // their captain has noticed something; the balloon hangs over her head on the far side of the net
  shout(p, t, d = 2.6, more = '') { const e = $('foe'), T = TEAMS[this.away], n = document.createElement('small'); n.textContent = T.short + '　' + p.d.name; e.replaceChildren(n, document.createTextNode(t)); if (more) { const q = document.createElement('small'); q.className = 'd'; q.textContent = more; e.append(q); } e.style.setProperty('--fc', this.away === 'bolt' ? '#6a35e8' : T.col.main); e.classList.remove('hide', 'in'); void e.offsetWidth; e.classList.add('in'); this.foe = { p, l: d }; this.foeAt(0); snd.shiftCue(this.pan(p)); }
  foeAt(dt) { const f = this.foe, e = $('foe'); if (!f) return; if ((f.l -= dt) <= 0) { this.foe = null; e.classList.add('hide'); return; } const q = this.ch.get(f.p).wp[5], [x, y, z] = this.proj(q.x, q.y + .30, q.z), w = f.w = f.w || e.offsetWidth, h = f.h = f.h || e.offsetHeight, X = clamp(x * W, w / 2 + 12, W - w / 2 - 12), Y = clamp((1 - y) * H - 16, h + 118, H * .7); e.style.visibility = z > 1 ? 'hidden' : ''; e.style.translate = `${X.toFixed(1)}px ${Y.toFixed(1)}px`; e.style.setProperty('--tx', clamp(50 + (x * W - X) / w * 100, 14, 86).toFixed(1) + '%'); }
  say(t, d = 2.2, at) { const e = $('say'); e.textContent = t; e.style.left = at ? at[0] * 100 + '%' : ''; e.style.top = at ? at[1] * 100 + '%' : ''; e.classList.remove('hide'); this.sayT = d; }
  caption(h, p, d = 2.4) { const e = $('cap'); e.replaceChildren(); const a = document.createElement('h3'); a.textContent = h; e.append(a); if (p) {
      const q=document.createElement('p');
      if(p.name)q.append(p.name);
      const num=n=>{const b=document.createElement('b');b.textContent=n;return b;};
      if(p.rally>=4)q.append(p.name?'　來回 ':'來回 ',num(p.rally),p.name?' 次':' 次的拉鋸戰');
      if(p.speed){
        const line=document.createElement('span');line.className='shotSpeed';
        line.append(p.label+' ',num(p.speed.launch));
        if(p.speed.bounce)line.append('　反彈 ',num(p.speed.bounce));
        line.append(' km/h');q.append(line);
      }
      e.append(q);
    } e.classList.remove('hide', 'in'); void e.offsetWidth; e.classList.add('in'); this.capT = d; }

  // ---------------- three against three in the town ----------------
  outside() { this.ref.c.group.visible = false; this.ref.away = true; $('hud').classList.add('street'); this.goalUI(); }
  goalUI() { const S = this.st, G = S.G, e = $('tGoal'); e.replaceChildren(); const b = document.createElement('b'); b.textContent=S.k==='trial'?'選拔　先得 7 分':G.n; const r = document.createElement('span'); for (let i = 0; i < (S.k==='trial'?0:G.need); i++) { const q = document.createElement('i'); if (i < S.got) q.className = 'on'; r.append(q); } e.append(b, r); e.classList.remove('hide'); }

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
  tidy() { this.dir.heat = null; if (!this.demo) { snd.calls.cancelMatch(); this.lips.length = 0; } const fx = this.fx, d = this.dir; this.letGo(); this.skids.clear(); this.smash?.end(); this.focus?.clear(); this.riseT = 0; this.speed.clear(); $('hud').classList.remove('film', 'whip'); this.rep.clear(); this.endRep(); this.mk = this.mkB = null; this.grades = [0, 0, 0, 0]; for (const c of this.ch.values()) { c.u.uLit.value = 0; c.u.uGlow.value = 0; } $('score').style.opacity = ''; d.queue = []; d.hold = 0; this.film.clear(); fx.clearPanels(1); this.film.shut(0); Brush.uncount(1); fx.dimWant = 0; fx.nightWant = 0; fx.lines.want = 0; this.tm = this.tm.filter(q => q.keep); $('cap').classList.add('hide'); }

  // ---------------- match events -> film, effects, sound ----------------
  on(e) {
    onPlay(this,e);
    if(!this.ended)this.pointbook?.see(e);
    if(!this.ended)this.logbook?.see(e,this.m);
    if(!this.ended&&this.promise)seePromise(this.promise,e,this.m);
    if(!this.ended&&this.leagueBook){
      this.leagueBook.see(e,this.m);
      const f=this.o.fixture||this.o.route,match=this.m;
      if(e.type==='point'&&!e.over&&!this.called&&!f.starter&&
         !match.teams[0].rot.some(q=>q.key==='me')&&match.subs>0&&
         (e.score[0]+e.score[1]>=f.early||e.score[1]-e.score[0]>=2)){
        // A substitution at a dead ball uses the existing huddle, with
        // both tactical timeouts still available to the human player.
        this.callDue=true;
        if(match.wantT===undefined){match.wantT=0;match.tmo[0]++;}
      }
    }
    // Two contacts can share a tick. Keep the server, scorer and
    // input logic on the live path while the shot shows both hands.
    const strike=this.inkMeet;
    if(this.ch.get(e.p)?.court && ['recv','set','attack','serve','block','joust','netPush'].includes(e.type))
      this.inkMeet={...e,time:this.m.t};
    const m = this.m, fx = this.fx, d = this.dir, us = p => p && p.team === 0, demo = this.demo, A = this.arena; const cinema = (n, o = {}, c) => { if (!demo) d.shot(n, { force: true, ...o }, c || d.name === 'stuff'); };
    if(e.type==='point' && !demo){
      const {p,reason}=e.loss||{};
      // Reserve the very short response with the whistle. PA and bench
      // use the same audio clock, so the next line waits for the release.
      if(p?.on && p.err_ && p.team!==e.win && reason!=='gap' && !this.dr)
        snd.speak('bitter',p,{reason,pan:this.pan(p),at:.32,settle:1.26});
      if(!e.over && !this.st)snd.announcePoint(e,this.away);
    }
    if (e.type === 'goal') { this.goalUI(); snd.stamp?.(4); } if (e.type === 'nogoal') this.later(1.5, () => { if (G_ === this && !this.ended) this.say(e.say, 2.4); });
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
      case 'newRally': this.tidy();
        if(this.series&&!this.ended){
          showEnds(this,true);checkpoint(this,save.d);save.put();
        }
        cinema(e.serving === 0 ? 'serveUs' : 'serveThem', { p: e.server }); if (e.point >= 0) { const endName=matchBall(this.series,e.point)?'賽末點':'局末點'; $('mp').textContent = (e.point ? '對手' : '我方') + endName; $('mp').classList.remove('hide'); if (!demo) this.say(e.point ? '對手'+endName+'，守住！' : endName+'，拿下它！', 1.8); } else $('mp').classList.add('hide'); break; // the camera glides back and the next server walks into the picture
      case 'timeout': this.tidy(); this.hd.start(e); break;
      case 'drill': this.drill(e); break;
      case 'serveReady': if (!demo) { snd.whistle(); this.ref.signal('serve', e.p.team); if (us(e.p) || snd.calls.has(e.p.key,'serve')) snd.speak('serve', e.p, { p: .62, at: .21 }); else snd.speak('ready', this.mate(), { p: .55, at: .35 }); if (d.name !== 'serveUs' && d.name !== 'serveThem') cinema(us(e.p) ? 'serveUs' : 'serveThem', { p: e.p }); } break;
      case 'call': if (!demo) this.later(.9, () => { if (this.gone || m.state !== 'preServe' && m.state !== 'serveWait') return; const team = m.teams[e.p.team], captain = team.all.find(p => p.key === team.T.cap) || e.p; this.an.get(captain)?.mi.set?.('grit', 1.4, 3); snd.captain(e.v, captain); this.tut('foe', '對手看出來了！', '一直打同一招，對手就會記住，還會互相提醒。<br>聽到她們喊什麼，<b>下一球就換別招</b>，她們就會撲空。'); }); break;
      // the hitter over there does not look for a gap: she has picked one of us
      case 'lock': if (!demo) { const c = this.ch.get(e.p), q = this.ch.get(e.at); d.only = ''; this.fling('square', { q: e.at, p: e.p }); d.only = 'square'; this.aimed = { p: e.p, q: e.at }; c.u.uGlow.value = .75; c.u.uGlowCol.value.set(TEAMS[this.away].col.acc); fx.mark(q, 'bang', Math.min(1.2, e.T + .3), { s: .30 }); this.an.get(e.at).mi.set?.('grit', 1.2, 3); snd.charge(); this.later(.10, () => snd.heart(.9)); fx.nightWant = .38; this.tut('sq'); } break;
      case 'unlock': if (!demo && this.aimed) { this.letGo(); if (m.state !== 'point') this.fling('theirs', {}); } break;
      case 'photo': break;
      case 'command': if (!demo) this.cutIn(e.p, e.n); break;
      case 'duo': if (!demo) this.cutTwo(e); break;
      case 'bend': if (!demo) fx.word('繞過去了！', V(m.ball.x, m.ball.y + .25, m.ball.z), { h: .15, c: '#ffc832', life: .8 }); break;
      case 'shove': if (!demo) { const c = this.ch.get(e.p), S = this.skids.start(e.p, c, { T: e.T, x: e.p.shv.x, z: e.p.shv.z, d: e.d }); if (S && (us(e.p) || e.d > .35)) { snd.squeak(1, this.pan(e.p)); if (e.d > .4) this.later(e.T * .45, () => { snd.sq = 0; snd.squeak(.9, this.pan(e.p)); }); } fx.bits.dust(e.p.x, e.p.z, 6 + e.d * 10 | 0, .8 + e.d); if (us(e.p) && e.d > .45) { fx.word('頂住!!', V(e.p.x, 2.05, e.p.z), { c: '#ff3b1f', h: .16, life: .9 }); d.kick = -5; fx.shake = Math.max(fx.shake, .5 + e.d * .3); navigator.vibrate?.(e.sq ? [30, 40, 50] : 35); } } break;
      case 'charge': if (!demo && e.p.team) { const L = LOOK[e.p.key]; this.ch.get(e.p).u.uGlow.value = .12; this.ch.get(e.p).u.uGlowCol.value.set(L.c); snd.charge(); snd.breath(.8); fx.nightWant = .10; this.later(.75, () => { fx.nightWant = 0; }); } break;
      case 'giant': if (!demo) { const c = this.ch.get(e.p); this.riseT = m.rt + 1.0; this.film.close(e.p, { mood: 'burn', quick: .10 }); this.film.shutIn(1.1); this.touch('leap', { grade: 'p', p: e.p }, { pos: { x: e.p.x, y: .12, z: e.p.z }, who: [...m.blk.list, m.hit?.p].filter(Boolean) }); c.u.uGlow.value = .12; c.u.uGlowCol.value.set('#ffffff'); snd.wall?.(1); snd.speak('block', e.p, { must: 1 }); fx.shake = Math.max(fx.shake, .5); this.big = m.rally; } break;
      case 'swallow': if (!demo) { this.swT = m.rt + 1.2; snd.zero(); snd.speak('reach', e.p, { must: 1 }); } break;
      case 'guess': this.eye = { k: e.k, r: m.rally }; break;
      case 'toss': if (this.foe) this.foe.l = Math.min(this.foe.l, .5); if (!demo) { d.queue = []; if (d.name !== (us(e.p) ? 'serveUs' : 'serveThem')) cinema(us(e.p) ? 'serveUs' : 'serveThem', { p: e.p }); d.o.go = 1; } if (e.style === 'jump' && !demo) { snd.riser(.45); if (!us(e.p)) snd.gasp(.35); } break;
      case 'jump': { const p = e.p; snd.jump(this.pan(p)); if (!demo && e.opt !== 'SV') { snd.speak('hit', p, {p: us(p) ? .7 : .44,pan:this.pan(p)}); snd.breath(us(p) ? clamp(.62 + m.cross * .05 + (m.matchPoint() >= 0 ? .15 : 0), 0, .95) : clamp(.34 + m.cross * .05, 0, .7)); if (us(p)) snd.inhale(); } else if (!demo && us(p)) { snd.breath(.55); } if(e.opt==='SV') fx.bits.dust(p.x,p.z,3,.65); else fx.bits.takeoff(p); if (us(p) && !demo) { this.grades[2] = e.grade === 'p' ? 2 : 1; if (e.opt === 'SV') { if (d.name !== 'serveUs') cinema('serveUs', { p }); } else { const full = m.ready(); if (full) this.soulUp(p); else { if (d.name !== 'hitter') cinema('hitter', { p }); this.an.get(p).mi.set('grit', 1.6, 8); this.touch('jump', e, { pos: { x: p.x, y: .10, z: p.z }, who: [p] }); } if (e.grade === 'p' && !full) snd.slow(); fx.dimWant = full ? .08 : .0; this.ch.get(p).u.uLit.value = 1; } } else if (!demo && !us(p) && e.opt !== 'SV') { if (d.name !== 'theirs') cinema('theirs', {}); d.o.up = d.t; } break; }
      case 'fake': fx.bits.dust(e.p.x, e.p.z, 5, .8); if (!demo) snd.jump(this.pan(e.p)); break;
      case 'overpass': {
        if(this.aimed)this.letGo();
        if(!e.tight){cinema('rally');break;}
        if(e.contest){
          cinema('theirs');
          if(!demo)this.say('網上爭球，抓準時機起跳！',.94);
        }else if(us(e.to)){
          cinema('hitter',{p:e.to});
          if(!demo)this.say('一傳過網，直接搶攻！',.84);
        }else{
          cinema('rally');
          if(!demo)this.say('球過網了，準備接防！',.80);
        }
        break;
      }
      case 'joust': case 'netPush': {
        snd.block(e.other ? .88 : .57,this.pan(e.pos),0);
        if(!demo)fx.ring(e.pos.x,e.pos.y,e.pos.z,.42,.19,'#fff7ca',{n:V(0,1,0)});
        break;
      }
      case 'netRelease': this.lastSpd=e.speed; cinema('rally');break;
      case 'rescue': {
        if(demo || !us(e.p))break;
        if(e.emergency) this.say(e.p.d.name+' 補舉！',.88);
        if(e.cover && (e.emergency || e.passer.down>m.t)){
          const {x,z}=e.spot;
          fx.ring(x,.025,z,.68,.44,'#81f6ee');
        }
        break;
      }
      case 'leap': snd.jump(this.pan(e.p)); fx.bits.dust(e.p.x, e.p.z, 5, .8); if (!demo && us(e.p)) { if (d.name === 'theirs') d.o.go ??= d.t; if (!(this.riseT > m.rt)) { this.riseT = m.rt + .85; this.film.close(e.p, { mood: 'burn', quick: .12 }); this.film.shutIn(.95); this.touch('leap', e, { pos: { x: e.p.x, y: .12, z: e.p.z }, who: [...m.blk.list, m.hit?.p].filter(Boolean) }); } } break;
      case 'wall': if (!demo) this.wallUp(e); break;
      case 'sit': if (d.name === 'theirs') d.o.back = d.t; if (!demo) { if (e.right && e.p) { const p = e.p; this.film.close(p, { mood: 'glare', quick: .10 }); this.film.shutIn(1.0); this.touch('read', e, { pos: { x: p.x, y: .95, z: p.z }, who: [p] }); snd.zero(); fx.bits.dust(p.x,p.z,3,.58); } else { for (const p of e.who) fx.mark(this.ch.get(p), 'bang', .8, { s: .22 }); this.say('她真的要扣，要跳起來攔！', 1.1); } } break;
      case 'fooled': if (!demo) { fx.mark(this.ch.get(e.p), 'what', 1.0, { s: .24 }); this.say('上當了！她只是輕輕一吊', 1.2); } break;
      case 'soul': if (!demo) { Brush.earn(e.n); if (e.n === 4) this.later(.7, () => { if (!this.gone) this.tut('soul'); }); } break;
      case 'five': { const q = e.pos; snd.clap(this.pan(q)); fx.ring(q.x, q.y, q.z, .55, .24, '#ffffff', { n: V(cam.position.x - q.x, cam.position.y - q.y, cam.position.z - q.z) }); fx.bits.sparks(q.x, q.y, q.z, 9, .55, '#ffd23e'); if (d.name === 'five') {  fx.word('啪！', V(q.x, q.y + .16, q.z), { h: .17, c: '#ffd23e', c2: '#ff8a1f', life: .7, dx: .16, dy: .02 }); } break; }
      case 'serve': case 'attack':
        if (e.charge) {
          if (!demo) snd.s('boom', .56*e.charge, {fix:1, rate:1.14});
          const q=e.pos, n=V(cam.position.x-q.x,cam.position.y-q.y,cam.position.z-q.z),size=.72+.38*strikeForce(e);
          fx.ring(q.x,q.y,q.z,size*(.38+.36*e.charge),.18,'#fff5d2',{n});
          fx.ring(q.x,q.y,q.z,size*(.26+.23*e.charge),.125,'#ffbe4a',{n});
        }
        if (!demo && e.type === 'attack' && this.bigHit(e)) break; this.strike(e); if (!demo && e.sq) this.cannon(e); else if (this.aimed) this.letGo(); if (!demo && !us(e.p) && e.type === 'attack' && !e.tip) { this.riseT = 0; const w = m.dig?.b, T = this.touch('foehit', { p: e.p, grade: e.grade }, { pos: e.pos, who: [e.p, ...(m.blk?.list || []).filter(q => q.air)] }); const hit_ = m.hands(0); this.later(T, () => { if (!hit_ && !this.aimed && m.state !== 'point' && d.name === 'theirs') { const D = m.dig, q = D && D.def === 0 && D.b ? D.b : w; if (q) this.fling(q.p.act.style === 'dive' ? 'digLow' : 'dig', { p: q.p }, q.P); } }); } if (!demo && !us(e.p) && e.tip) fx.mark(this.ch.get(m.dig?.b?.p || m.teams[0].rot[4]), 'bang', .8, { s: .26 }); if (!demo && !us(e.p) && e.tip) snd.speak('tip', m.teams[0].all.find(p => p.on && p.key === 'libero') || m.teams[0].rot.find(p => p.on && p.key === 'setter') || this.mate(), { any: 1, must: 1, at: .05 }); break;
      case 'set': { if (e.mix && !demo) { fx.mark(this.ch.get(e.to), 'heart', 1.2, { s: .24 }); if (e.mix !== e.to) { fx.mark(this.ch.get(e.mix), 'heart', 1.0, { s: .20, late: .1 }); { const r = Math.random(); snd.speak('co', r < .55 ? e.mix : r < .8 ? e.p : e.to, { must: 1, at: .02 }); } } this.tut('mix', '合擊！', '她先跳起來騙對手，真正的主角從她背後竄出來打。<br>兩個人越有默契，這一招越準。'); } if (e.k !== 'D') snd.setT(this.pan(e.pos), !demo && us(e.p) ? e.grade : undefined); if (!demo && !e.zero && !e.mix) snd.speak('set', e.p, {p:.40,pan:this.pan(e.pos)}); if (!demo) { fx.bits.sparks(e.pos.x, e.pos.y, e.pos.z, us(e.p) ? 10 : 4, us(e.p) ? .5 : .35, '#fffaf0'); if (us(e.p) && e.to) { const T = this.touch('set', e, { pos: e.pos, who: [e.p], to: m.hit?.pc }), go = () => { if (this.gone || m.hit?.p !== e.to || d.name === 'soul') return; cinema('hitter', { p: e.to, zero: e.zero }); this.an.get(e.to).mi.set('grit',1.5,8); if (e.zero) this.zero(e); }; this.later(T, go); if (e.grade === 'p' && e.k === 'Q') this.grades[2] = 2; } else if (!us(e.p)) { const b_ = m.blk?.def === 0 && m.blk.list[0]; if (b_ && !e.zero) this.fling('theirs', { p: b_ }, { x: b_.act.tgt ?? b_.x, z: .4 }); else cinema('theirs', {}); if (e.zero) this.zero(e); } } break; }
      case 'recv': { this.an.get(e.p).absorb(e, m.t, demo || this.dr ? null : strike, m); const p = e.p, hard = e.speed > 13, stood = this.aimed && us(p); if (this.aimed) { this.dir.o.stay = 1; const A_ = this.aimed; this.later(stood ? .46 : .05, () => { if (this.aimed !== A_) return; this.letGo(); if (m.state === 'pass' && m.setPlan?.i === 0) this.fling('set', { p: m.setPlan.S }, m.setPlan.tgt); }); } if (stood && !demo) { fx.ring(p.x, .02, p.z, 2.6, .5, '#fffaf0', { jag: 1 }); fx.ring(e.pos.x, e.pos.y, e.pos.z, 1.5, .34, TEAMS[this.away].col.acc, { n: V(0, .25, 1), jag: 1 }); fx.bits.sparks(e.pos.x, e.pos.y, e.pos.z, 16, 1, '#ffd23e'); snd.boom(.55); } if (us(p) && p.role === 'L' && (e.sw || e.dive && e.grade === 'p')) this.savedBy = m.rally; snd.bump(clamp(e.speed / 20, .3, 1), this.pan(e.pos), !demo && us(p) ? e.grade : undefined); if (e.dive) snd.dive(this.pan(p)); if (!demo && (e.dive || hard)) { if (us(p) && m.cross >= 6 && Math.random() < .5) snd.speak('hold', this.mate(p), { any: 1, at: .30, must: 1 }); else snd.speak('saved', p, { p: e.dive ? 1 : .55, pan: this.pan(p), at: .28, must: e.dive }); if (e.dive || hard && !m.attackInfo?.serve) snd.ooh(Math.min(.62, .26 + .07 * m.cross)); } if (e.sw) this.later(.10, () => { if (!this.gone) snd.roar(1.1, { v: .8 }); }); if (!demo && us(p) && e.grade !== 'b' && !(e.dive || hard)) { const H_ = m.teams[0].rot.filter(q => q.on && q !== p && q.act.k === 'hit' && q.role !== 'S'); if (H_.length) snd.speak('ask', H_[Math.random() * H_.length | 0], { p: .7, at: .34 }); } if (us(p)) { fx.dropPanel(1, .06); if (!demo && fx.panelUp(2)) { this.punch(e.dive ? .4 : 1.2); this.film.shutIn(e.dive ? .34 : .26); } this.grades = [e.grade === 'p' ? 2 : 1, 0, 0, 0]; if (!demo) { const T = this.touch(e.dive ? 'dive' : 'recv', e, { pos: e.pos, who: [p], hard }); if (e.dive) { this.saved(e); this.later(.10, () => this.shoot('save', `${p.d.name}捨身救球`)); } this.later(T + (e.dive ? .16 : 0), () => { if (m.state === 'pass' && m.setPlan?.i === 0) this.fling('set', { p: m.setPlan.S }, m.setPlan.tgt); }); } } else if (!demo) { const T = this.touch(e.dive ? 'foedive' : 'foe', e, { pos: e.pos, who: [p], hard }); this.later(T, () => { if (m.state === 'pass' && !this.gone) cinema('rally', {}); }); snd.speak('saved', p, { p: .4, pan: this.pan(p) }); } if (e.dive) fx.ring(e.pos.x, .02, e.pos.z, 1.3, .42, '#fffaf0'); else fx.ring(e.pos.x, e.pos.y, e.pos.z, hard ? .9 : .6, .28, '#fffaf0', { n: V(0, .4, p.s * -1), jag: hard }); if (hard || e.dive) { fx.bits.sparks(e.pos.x, e.pos.y, e.pos.z, e.dive ? 5 : 8, .6, '#fffaf0'); if (!e.dive) fx.bits.dust(p.x, p.z, 6, 1); fx.shake = Math.max(fx.shake, .3); if (!us(p)) fx.word(e.dive ? '撈起來!!' : '接住!', V(e.pos.x, e.pos.y + .5, e.pos.z), { c: TEAMS[this.away].col.acc, h: .13, life: .8 }); A.cheer[us(p) ? 0 : 1] = .75; if (e.dive || !m.attackInfo?.serve) snd.roar(m.cross > 5 ? .8 : .5, { v: Math.min(.85, .22 + .11 * m.cross) }); } this.ballV.hit(0, 1, 0, .34); fx.lines.want = 0; fx.dimWant = 0; fx.nightWant = 0; break; }
      case 'block': { const p = e.p, st = e.result === 'stuff'; if (this.aimed) this.letGo(); if (!st && !demo && !us(p)) { d.queue = []; d.hold = 0; if (!e.blast) d.shot(e.result === 'side' ? 'pan' : 'rally', {}); } if (st) this.mkB = { p, t: m.t, x: e.pos.x };
        const wait=this.smash.deflect(strike,this.inkMeet);
        snd.block(st || e.blast ? 1 : .7, this.pan(e.pos), wait); if (!demo) snd.speak('block', p, { p: st ? 1 : .4, pan: this.pan(e.pos), at: wait+(st ? .06 : .02), must: st, any: 1 }); if (!this.smash.on) m.freeze = this.smash.blockHold(e); fx.wallBurst(e.pos, st || e.blast, wait); if(e.pos.y<NET+.25) A.pushNet(e.pos.x, NET-.055, p.s*(st?2.8:1.65)); fx.word(st ? '碰!!' : e.blast ? '打穿!!' : e.result === 'side' ? '打手!' : '觸球!', V(e.pos.x, e.pos.y + .25, e.pos.z), { c: st ? (us(p) ? '#ff3b1f' : TEAMS[this.away].col.acc) : e.blast ? '#ff3b1f' : '#fffaf0', h: st || e.blast ? .20 : .13, life: wait+(st ? 1.0 : .7), late: wait }); if (!demo && us(p)) { this.riseT = 0; const T = this.touch(st ? 'stuff' : 'block', e, { pos: e.pos, who: [...(m.blk?.list || [p]), e.hitter].filter(Boolean) }); if (st && !this.dr) this.later(T, () => { if (this.mkB?.p === p && m.state !== 'preServe') (this.heat = this.heat || new Heat(this)).wall(e); }, true); if (!st) this.later(T + .10, () => { const D = m.dig; if (m.state !== 'point' && D && D.def === 0 && D.b) this.fling(D.b.p.act.style === 'dive' ? 'digLow' : 'dig', { p: D.b.p }, D.b.P); else if (m.state !== 'point' && d.name === 'theirs') d.shot('pan', { force: true }); }); } if (st && !demo) { if (us(p)) { this.later(.12, () => this.shoot('wall', `${p.d.name}封死對手`)); snd.wall?.(1); this.film.close(p, { mood: 'roar' }); this.film.shutIn(.9); } d.shot('stuff', {}); this.shut = { p, vic: e.hitter && e.hitter.team !== p.team ? e.hitter : null, r: m.rally }; } this.ballV.hit(0, 0, 1, .45); fx.lines.want = 0; fx.dimWant = 0; fx.nightWant = 0; A.cheer[us(p) ? 0 : 1] = 1; break; }
      case 'net': snd.net(this.pan(e.pos)); A.pushNet(e.pos.x, Math.min(e.pos.y, NET - .035), Math.sign(e.vz || m.ball.vz || 1) * clamp(e.speed * .7, 3, 11)); fx.word('觸網!', V(e.pos.x, NET + .2, 0), { h: .15, c: '#fffaf0' }); break;
      case 'miss': if (this.aimed) this.letGo(); snd.breath(0); if (!demo) { fx.bits.dust(e.p.x, e.p.z, 8, 1.2); if (us(e.p)) snd.gasp(.4); if (e.p.act?.dive) snd.dive(this.pan(e.p)); } break;
      case 'shank': this.an.get(e.p).absorb(e, m.t); if (this.aimed) { const A_ = this.aimed; this.dir.o.stay = 1; this.later(.5, () => { if (this.aimed === A_) this.letGo(); }); if (!demo && us(e.p)) { snd.boom(.7); fx.shake = Math.max(fx.shake, .9); fx.ring(e.p.x, .02, e.p.z, 2.8, .5, '#fffaf0', { jag: 1 }); fx.bits.dust(e.p.x, e.p.z, 14, 1.8); } } if (!e.slip) this.wild = m.rally; if (d.name === 'fly') { d.queue = []; d.shot('pan', {}); } snd.bump(.8, this.pan(e.pos)); if (!e.slip) fx.word(us(e.p) ? '噴掉了!' : '噴掉!', V(e.pos.x, e.pos.y + .5, e.pos.z), { h: .13, c: '#fffaf0' }); break;
      case 'bite': if (!demo) fx.mark(this.ch.get(e.p), 'what', 1.0, { s: .24 }); break;
      case 'read': if (!demo) this.say('讀到了！隊友提早補位', 1.1); break;
      case 'choice': if (!demo) this.grades[1] = e.grade === 'p' ? 2 : 1; break;
      case 'judge': { if (!demo) { this.feel(e); if (e.grade !== 'b') touch.learnt(e.beat, m); } if (e.beat === 'block' && d.name === 'theirs' && (e.grade === 'o' || e.grade === 'b' || e.off)) d.o.back = d.t; if (e.off) break; if (e.beat === 'hit') this.grades[3] = e.grade === 'p' ? 2 : 1; if (!demo && e.grade === 'p') this.gain(e.who, 2, '完美'); break; }
      case 'early':
      case 'late': snd.breath(0); if (!demo) Brush.uncount(200); if (this.smash.on) this.smash.end(); $('hud').classList.remove('whip'); if (e.beat === 'block' && d.name === 'theirs') d.o.back = d.t; if (e.type === 'early') {
        if(!demo && e.whiff) {
          fx.word('太早，揮空！',{sx:clamp(this.rx??.5,.25,.75),sy:clamp(this.ry??.5,.2,.70)},{h:.12,c:'#ffbc42',life:.8,dy:.08,dx:0,rot:-.04});
          if(e.who)this.an.get(e.who)?.mi?.set('shock',.76,4);
        }
        break;
      }
      if (!demo && e.beat !== 'block' && !e.out && !e.cover) { fx.word({ recv: '沒接！', set: '沒托！', jump: '沒跳！', hit: '沒打！' }[e.beat] || '沒接！', { sx: clamp(this.rx ?? .5, .22, .78), sy: clamp(this.ry ?? .5, .2, .72) }, { h: .15, c: '#ffd23a', life: .95, dy: .10, dx: 0, rot: -.05 }); if (e.who) this.an.get(e.who)?.mi?.set('shock', 1.4, 8); } break;
      case 'ready': if (!demo && e.beat === 'cover') { snd.squeak(.7, 0); touch.know('cover'); } if (!demo && e.who && e.beat !== 'block') { fx.bits.dust(e.who.x, e.who.z, 3, .5); snd.squeak(.55, this.pan(e.who)); } break;
      case 'slide': if (!demo) { fx.mark(this.ch.get(e.p), 'bang', .7, { s: .22 }); snd.shiftCue(this.pan(e.p)); } break;
      case 'noopt': if (!demo) this.say('一傳太差，那一點托不到', 1.2); break;
      case 'floor': {
        if (!demo && e.why === 'kill')
          this.rep.record(e.t, { ...m.ball, ...e.pos, y: BALL_R, contact: true });
        const impact=e.rebound?.force??clamp(e.speed/28,0,1);
        if(e.rebound)fx.landing(e.pos,e.rebound);
        snd.breath(0); const q = e.pos, big = e.speed > 14, tier = e.tier; snd.floor(.16+.84*impact, this.pan(q)); if (big) { const ours = !this.mk || this.mk.p.team === 0; fx.shake = .07+.16*impact + tier * .055; if (!demo) {
        const T=.075+tier*.028;
        this.focus.hit({ T, pos:q, floor:true, sq:.28+.65*impact, n:V(0,1,0), big:0 });
        if(tier>0) snd.boom(.34+.16*tier);
        navigator.vibrate?.(ours ? [60+tier*20,40,30] : 45);
        this.dir.kick=-(.38+impact*.87+tier*.42);
      }
      fx.lines.want=fx.lines.k=0;
      this.speed.clear();
      m.freeze = demo ? .04 : .075 + tier * .028;
    } this.ballV.hit(0,1,0,.065+.27*impact); break; }
      case 'bounce': this.ballV.hit(0, 1, 0, clamp(e.speed*.052,.10,.32)); snd.bounce(clamp(e.speed / 6, .1, 1), this.pan(e.pos || m.ball)); break;
      case 'point': if (this.aimed) this.letGo(); if (!demo) { this.film.shutIn(.12); Brush.uncount(); } this.pointFilm(e); if(this.series){recordPoint(this);checkpoint(this,save.d,e.win);} if(!demo)save.put(); break;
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
  }
  zero(e) { // the ball travels in a straight line and she is already there
    snd.zero(); this.fx.lines.want = .13; this.later(.5, () => { this.fx.lines.want = 0; });
  }
  saved(e) { // thrown away and not lost: the ball comes up from just above the floor
    const m = this.m, fx = this.fx, h = Math.max(1, Math.round((e.pos.y - .105) * 100)); fx.shake = .45; fx.lines.want = .35; this.later(.28, () => { fx.lines.want = 0; }); snd.roar(.8, { v: .8 }); const sw = this.swT > m.rt; if (h < 16 && !sw) fx.word(`離地${h}公分！`, H > W ? { sx: .31, sy: .655 } : V(e.pos.x, e.pos.y + .30, e.pos.z), { h: H > W ? .125 : .088, c: '#ffd23e', life: 1.05, dx: 0, dy: H > W ? 0 : .05, rot: -.04 }); fx.bits.dust(e.p.x, e.p.z, 12, 1.7);
  }
  // Her own command: the world holds its breath for a blink while a slanted strip with her face shoots across the page, and its name is called out.
  cutIn(p, name) {
    const fx = this.fx, T = W < H, c = this.ch.get(p), col = this.film.col(p), left = p.x < 0; this.quiet(); fx.clearPanels(1); this.an.get(p).mi.set('grit', 1.0, 9);
    const S = T ? [[-.02, .800], [1.02, .862], [1.02, .690], [-.02, .628]] : [[-.02, .80], [.62, .86], [.56, .56], [-.02, .50]];
    fx.panel(0, S, .62, PANEL.cut(c, left ? -1 : 1, col, { strip: T }), { from: left ? 'left' : 'right', quick: .10, words: [[name, T ? .5 : .30, T ? .650 : .50, { h: Math.min(.44, 1.55 / name.length) * (T ? 1 : .72), c: '#ffd23e', c2: '#ff5436', rot: T ? -.06 : -.05, late: .03 }]] }); snd.zero(); snd.whoosh(.8); snd.boom(.5); fx.shake = Math.max(fx.shake, .3); navigator.vibrate?.(24); this.m.freeze = Math.max(this.m.freeze, .40); c.u.uGlow.value = .4; c.u.uGlowCol.value.set(col); this.later(.5, () => { c.u.uGlow.value = 0; }, true);
  }
  // The play for two: both faces, one torn across the other, and the name between them.
  cutTwo(e) {
    const fx = this.fx, T = W < H, A = this.ch.get(e.a), B = this.ch.get(e.b), ca = this.film.col(e.a), cb = this.film.col(e.b); this.quiet(); fx.clearPanels(1); this.film.shut(0); for (const p of [e.a, e.b]) this.an.get(p).mi.set('bold', 1.4, 9);
    const L = T ? [[[-.02, .930], [1.02, .985], [1.02, .705], [-.02, .610]], [[-.02, .590], [1.02, .685], [1.02, .400], [-.02, .345]]] : [[[-.02, 1.02], [.60, 1.02], [.44, -.02], [-.02, -.02]], [[.63, 1.02], [1.02, 1.02], [1.02, -.02], [.47, -.02]]];
    fx.panel(0, L[0], 1.02, PANEL.cut(A, -1, ca, { gold: 1 }), { from: 'left', quick: .13 }); fx.panel(1, L[1], .94, PANEL.cut(B, 1, cb, { gold: 1 }), { from: 'right', quick: .13, delay: .08, words: [[e.n, .5, T ? .640 : .5, { h: Math.min(.52, 1.70 / e.n.length), c: '#ffd23e', c2: '#ff5436', rot: -.08, late: .10 }]] });
    snd.zero(); snd.whoosh(1); snd.charge(); this.later(.16, () => { snd.boom(.9); fx.shake = Math.max(fx.shake, .8); fx.flash = Math.max(fx.flash, .5); }, true); navigator.vibrate?.([20, 40, 60]); this.m.freeze = Math.max(this.m.freeze, .82); this.duoC = { c: e.c, r: this.m.rally, L: [e.a, e.b] }; for (const p of [e.a, e.b]) { const u = this.ch.get(p).u; u.uGlow.value = .5; u.uGlowCol.value.set(e.c); } this.later(1.5, () => { for (const p of [e.a, e.b]) this.ch.get(p).u.uGlow.value = 0; }, true);
  }
  // experience: who did what. n points for player p, w: the word on the result page
  gain(p, n, w) { if (!p || p.team || this.dr || this.demo) return; this.xp[p.key] = (this.xp[p.key] || 0) + n; this.nice[w] = (this.nice[w] || 0) + 1; }
  // which hits get a comic panel: the soul spike, a chain without a single flaw, a match point struck cleanly, and the other side's own finisher
  bigHit(e) {
    const m = this.m, us = e.p.team === 0, last = m.matchPoint() === e.p.team && (e.grade === 'p' || !us && e.tier > 0); const flawless = us && (e.tier > 1 && this.grades.every(q => q > 1) || e.grade === 'p' && ['line', 'cross'].includes(m.attackInfo?.lane)), /* struck at the very top, into the open lane, and nobody is going to reach it */ down = m.fate() === 'kill'; if (e.tip || e.kind === 'roll' || this.paged === m.rally || !(e.special || (us ? down && (flawless || last) : last))) { this.smash.end(); return false; }
    if (!e.special && us && !last && this.heatN !== m.rally) { this.heatN = m.rally; if ((this.turnN = (this.turnN || 0) + 1) % 2) { this.smash.end(); return false; } } /* every other time the hall itself is the page */ const big = e.special && us, orbit = this.smash.canOrbit(e, down), T = orbit ? BEAT * 9 : big ? BEAT * 2 : us ? .56 : BEAT, v = m.ball.path.v0, dir = V(v.x, v.y, v.z).normalize(), i = this.an.get(e.p).mi; this.fx.clearPanels(1); this.film.shut(0); this.quiet(); this.focus.clear(); this.smash.hit(e.p, e.pos, v, { T, orbit, out: big ? .17 : .12, big, art: !!e.art }); if (us && !orbit && !e.art) this.later(.07, () => this.focus.hit({ T: T - .07, pos: e.pos, n: dir, sq: .95, bg: .90, big: 0, tone: 'hit', who: [e.p] })); i.set('grit', T, 9); this.later(T - .14, () => i.set('roar', .9, 9)); this.dir.kick = 0;
    m.freeze = T; $('hud').classList.remove('whip'); if (snd.quietT) snd.hush(0); snd.spike(1, 2, 0); snd.boom(big ? 1 : .8); snd.duck(.75, T, .3); this.ballV.hit(dir.x, dir.y, dir.z, 0); this.fx.dimWant = this.fx.nightWant = 0; this.fx.night = 0; this.fx.dim = 0;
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
    const m = this.m, fx = this.fx, p = e.p, us = p.team === 0, demo = this.demo, c = this.ch.get(p), pw = clamp((e.speed - 10) / 16, .15, 1.15), t = e.tier, soft = e.tip || e.kind === 'roll', dir = V(m.ball.path.v0.x, m.ball.path.v0.y, m.ball.path.v0.z).normalize(); c.u.uGlow.value = 0; c.u.uLit.value = 0; $('score').style.opacity = ''; if (this.smash.on) this.smash.end(); fx.dropPanel(0); fx.dropPanel(1); if (us && !demo) { this.punch(1.2); this.film.shutIn(e.special ? .7 : .42); } fx.dimWant = 0; fx.nightWant = 0; fx.lines.want = 0; this.lastSpd = e.speed; if (snd.quietT) snd.hush(0); if (!demo) snd.breath(0);
    if (soft) { if (!sounded) snd.setT(this.pan(e.pos), !demo && us ? e.grade : undefined); fx.word(e.tip ? '吊!' : '輕推', V(e.pos.x, e.pos.y + .15, e.pos.z), { h: .11, c: '#fffaf0' }); if (us && !demo) this.dir.shot('smash', { p }); else if (!demo) this.dir.shot('dig', { p: m.dig?.b?.p || m.players[0] }); return; }
    if (!sounded) snd.spike(pw, e.special ? 2 : t, this.pan(e.pos)); this.ballV.hit(dir.x,dir.y,dir.z,.11+.235*strikeForce(e)); this.mk = { p, t: m.t, x: e.pos.x }; const stop=.045 + pw * .03 + t * .018; m.freeze = demo ? 0 : sounded ? stop : this.smash.strikeHold(e,stop); fx.shake = .075 + pw * .055 + t * .022;
    if (demo) return;
    const L = fx.lines; this.dir.kick = .48 + .5*strikeForce(e) + t * .36; L.want = e.special ? .23 : .06+.11*strikeForce(e); L.w = 0; L.r = .54; this.later(.20 + t * .05, () => { L.want = 0; L.w = 0; });
    if (us) { if (e.art) { const T_ = m.ball.path.tDown(BALL_R) - m.t; m.film(.34, T_ * .82 / .34); this.dir.cutNow = true; this.dir.shot('free', { p, fn: this.arts.view(e), force: true }, true); } else if (e.type === 'attack' && !this.dr && m.fate() === 'kill' && (m.attackInfo?.duo || e.grade === 'p' || m.attackInfo?.lane) && (this.heat = this.heat || new Heat(this)).spike(e, !!m.attackInfo?.duo)) { /* the lens has it */ } else this.dir.shot(e.type === 'serve' ? 'rally' : 'fly', { p }); if (e.special) { snd.hush(0); snd.soul(e.art, this.pan(e.pos)); } if (e.zero) for (const q of m.teams[1].rot) if (q.on && q.act.k === 'blk') fx.mark(this.ch.get(q), 'what', 1.1, { late: .25, s: .24 }); }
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
    const m=this.m, at=(delay,fn)=>this.film.when(delay,fn);
    const err=e.loss?.p, reason=e.loss?.reason;
    const mistake=err?.on && err.team!==e.win && err.err_ && reason!=='gap';
    const side=team=>m.players.filter(p=>p.on && !p.ghost && p.team===team);
    const reply=(team,except,group)=>{
      const list=side(team).filter(p=>p!==except && snd.calls.has(p.key,group));
      if(list.length)snd.speak(group,list[Math.floor(Math.random()*list.length)]);
    };
    // Film.line already voices the scorer. Teammates do not claim a miss.
    if(!by || e.over)at(mistake?2.24:.65,()=>reply(e.win,by,e.over?'win':'good'));
    if(!e.over && mistake)at(3.12,()=>reply(1-e.win,err,'ok'));
  }
  pointCaption(e) {
    const {by,info={}}=e,us=e.win===0;
    const n = by ? by.d.name : '', w = { kill: info.overpass ? '過網搶攻' : info.kind === 'joust' ? '爭球得分' : info.kind === 'push' ? '網前推球' : info.opt === 'Q' ? '快攻得分' : info.opt === 'P' ? '後排攻擊' : info.kind === 'tip' ? '吊球得分' : info.zero ? '快攻得分' : '扣球得分', ace: '發球直接得分', stuff: '攔網封殺', tool: '打手出界', out: us ? '對手出界' : '打出界了', net: us ? '對手觸網' : '掛網了', in: '落地得分' }[e.why] || '得分';
    const h = info.kind === 'drop' ? '沒按到，球掉了' : n && (e.why === 'kill' || e.why === 'ace' || e.why === 'stuff' || e.why === 'tool') ? w + '！' : w;
    const sub=n||e.rally>=4?{
      name:n,rally:e.rally,speed:pointSpeeds(e),label:info.serve?'發球':info.kind==='tip'?'吊球':'擊球'
    }:null;
    this.caption(h,sub,5.2);
  }
  pointFilm(e) {
    // The coach tracks blocks in play. The result only credits a rally won at the net.
    if (e.win === 0 && e.why === 'stuff') this.blockPoints++;
    const m = this.m, us = e.win === 0, demo = this.demo, by = e.by, d = this.dir, fx = this.fx, A = this.arena, info = e.info || {}; A.setScore(e.score, m.pendingRot ?? (e.win !== m.serving ? e.win : m.serving)); if (demo) { m.slap(1.1, .2); return; } this.setScore(e.score, e.win); if (e.over) $('mp').classList.add('hide'); this.streak = us ? Math.max(1, (this.streak || 0) + 1) : Math.min(-1, (this.streak || 0) - 1); snd.whistle(e.over); this.ref.signal('whistle'); this.later(.55, () => this.ref.signal('point', e.win)); snd.point(us); snd.pointCrowd(A.stands.support); this.cheerUp(e, us, by); this.moods(e, by); if (e.over) this.later(1.4, () => snd.whistleEnd()); fx.lines.want = 0; fx.dimWant = 0; this.grades = this.grades || [0, 0, 0, 0];
    this.later(.38,()=>{if(G_===this&&m.state==='point')this.pointCaption(e);});
    // the film after a point. Ours: the camera lets the ball bounce, flies back over the net and finds the scorer, then opens up to the whole team; one move, no cut.
    // Theirs: one soft change to whoever has a face worth seeing, and that is all.
    this.film.winnerAt=0;
    const q = m.ball, F = this.film, big = info.spd > 15 && e.why !== 'net' && e.why !== 'stuff' && Math.abs(q.z) < 11, slow = e.special || e.over; d.hold = 0; d.queue = []; let at = .75; if (this.wild === m.rally && !us) { /* the ball is somewhere under the seats: stay with the one who could not hold it */ } else if (this.hero === m.rally) { /* seen already, and still in the picture */ at = .62; } else if (big || info.kind === 'tip') d.shot('impact', { q: { x: big ? q.x : clamp(q.x, -5, 5), z:q.z }, driven:big }); else if (e.why === 'stuff') { at = 1.45; const h_ = this.shut; if (us && h_ && h_.r === m.rally && h_.p.team === 0 && this.hero !== m.rally) this.later(.04, () => { if (!this.gone) this.film.stuff(h_.p, h_.vic); }); } /* the big page only when the ball is really down */ if (slow) { this.slowmo(.35, .5); at += .25; }
    const mk=e.why==='stuff'?this.mkB:this.mk;
    const winner=e.why==='kill' && mk && mk.p===by;
    const chase=this.rep.ballCam && us && winner;
    // Once for our first clean winner, then the match point. Never take
    // the controls or change the camera while a ball is still playable.
    const showFinish=!this.dr && !chase && winner && info.kind==='spike' &&
      !info.overpass && this.lastSpd>14 && (e.over || us&&!this.finishSeen);
    const plan=showFinish && this.rep.finishPlan(mk.p,mk.t);
    const want=(e.over||chase||plan) && mk && info.kind!=='tip' && info.kind!=='roll';
    F.mourn(1 - e.win);
    if (want) {
      m.pauseLen = 9;
      F.when(at + .05, () => {
        fx.clearPanels(1);
        const kind=chase?'chase':plan?'finish':e.why==='stuff'?'stuff':'hit';
        if(this.startRep(mk,kind,plan)===false)this.repDone();
        else if(this.rep.finish)this.finishSeen=true;
      });
      this.repDone = () => {
        this.repDone = null;
        if (m.state !== 'point' || this.gone) return;
        const duration = F.celebrate(e, .04);
        m.pauseLen = m.rt - m.stR + duration;
        if (e.over) this.later(duration, () => { if (G_ === this) endMatch(this); });
      };
    } else {
      { const T = F.celebrate(e, at); m.pauseLen = at + (this.st && !e.over ? Math.min(T, 3.0) : T); }
      if (e.over) this.later(m.pauseLen + .4, () => { if (G_ === this) endMatch(this); });
    }
    if (us) this.closer(e, by, info);
    if (e.over) m.hold = true;
  }
  // the setter and whoever scored know each other a little better now
  closer(e, by, info) {
    { const g = info.hg === 'p' || e.grade === 'p'; if (e.why === 'stuff') this.gain(by, 12, '攔網'); else if (e.why === 'ace') this.gain(by, 12, '發球得分'); else if (by && (e.why === 'kill' || e.why === 'tool')) this.gain(by, info.duo ? 16 : info.special ? 14 : g ? 9 : 6, info.duo ? '合體技' : '扣球得分'); if (info.duo) for (const p of [info.duo.a, info.duo.b]) if (p !== by) this.gain(p, 10, '合體技'); if (this.savedBy === this.m.rally) this.gain(this.m.teams[0].lib, 6, '救球'); if (e.rally >= 6) for (const p of this.m.teams[0].all) if (p.on) this.gain(p, 3, '長來回'); }
    const m = this.m, S = m.teams[0].rot[0], hit = by && by !== S && !info.overpass && ['L', 'Q', 'R', 'P'].includes(info.opt) && (e.why === 'kill' || e.why === 'tool'), D = this.savedBy === m.rally ? m.teams[0].lib : null, L = []; if (hit) L.push([by, 3 + (info.mix ? 2 : 0) + (info.zero ? 1 : 0) + (info.tier > 1 ? 1 : 0)]); else if (by && by !== S && e.why === 'stuff') L.push([by, 2]); if (D) L.push([D, 3]); if (!L.length) return; const C = p => this.ch.get(p); let late = Math.max(1.15,this.film.winnerAt+.12); for (const [p, n] of L) { const up = bond.add(p.key, n); m.bond = bond.levels; this.later(late, () => { if (this.gone || m.rally!==e.loss?.rally || m.skip) return; this.fx.mark(C(p), 'heart', 1.5, { s: .20, sd: -1 }); this.fx.mark(C(S), 'heart', 1.5, { s: .20, late: .12 }); this.near_(S, p, n, up); }, true); late += up ? 3.4 : 1.6; }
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
  finishFX(r){
    const q=r.finish,fx=this.fx;
    if(q.change){
      if(q.segment===0){
        // Clear dust and impacts still running on the live timeline.
        for(const b of fx.bits.s)b.l=0;
        for(const r of fx.rings){r.l=0;r.m.visible=false;}
      }
      if(q.segment===2)fx.lines.want=0;
    }
    if(!q.lifted&&r.t>=q.launch){
      q.lifted=true;
      fx.bits.takeoff({x:q.plant.x,z:q.plant.z,vx:0,vz:-q.s,s:q.s});
    }
    if(!q.spray&&r.t>=q.tc-.07){
      q.spray=true;
      for(let i=0;i<11;i++){
        const a=i*2.4,k=.54+.55*(i%4),h=q.head;
        fx.bits.add(1,h.x+.14*Math.cos(a),h.y+.095+.07*Math.sin(a),h.z-.10*q.s,
          k*Math.cos(a),.37+k*Math.sin(a),-q.s*(.95+k),.026+.008*(i%3),.29+i*.009,'#e4faff',
          {gr:3.8,r:a,sy:.39,sx:1.6,d:.86});
      }
    }
    if(!q.bounced&&r.rt>=q.finish){
      q.bounced=true;
      snd.replayImpact('land');
      fx.ring(q.floor.x,.019,q.floor.z,.88,.31,'#fff8df',{n:V(0,1,0)});
    }
  }
  startRep(mk, kind, plan) { if (this.demo || !this.rep.start(mk.p, mk.t, kind, mk.x > 0 ? -1 : 1, plan)) return false; this.repB = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: this.m.ball.spin, tier: 2 }; $('rep').classList.remove('hide'); $('hud').classList.toggle('ballCam', !!this.rep.tracking); $('beats').classList.add('hide'); if (!this.rep.chase) snd.whoosh(.6, true); this.softCut(); this.fx.words.forEach(w => w.l = this.rep.finish ? 0 : Math.min(w.l, .05)); $('cap').classList.add('hide'); }
  endRep() { if (!this.repB) return; this.repB = null; this.rep.on = false; $('hud').classList.remove('ballCam'); $('rep').classList.add('hide'); $('beats').classList.remove('hide'); this.fx.lines.want = 0; this.softCut(); this.dir.cutNow = true; for (const c of this.ch.values()) for (const h of c.chains) h.init = false; this.repDone?.(); }
  softCut() { const d = this.dir.old; if (!d.ok) return; const p = cam.position.clone(), q = cam.quaternion.clone(), f = cam.fov; cam.position.copy(d.p); cam.quaternion.copy(d.q); cam.fov = d.f; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.fx.keepPicture(this.scene, cam); cam.position.copy(p); cam.quaternion.copy(q); cam.fov = f; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); } // the old picture stays for a moment and melts into the new one
  setScore(s, win) { for (const [i, k] of [[0, 'sA'], [1, 'sB']]) { const e = $(k), b = e.querySelector('b'); if (b.textContent !== String(s[i])) { b.textContent = s[i]; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } e.classList.toggle('sv', (this.m.pendingRot ?? this.m.serving) === i); } }
  tut(k) { const T = { soul: '四個字都亮了！下一次扣球是必殺球！', tmo: '對手連續得分，右上角可以喊暫停', foe: '她們看出來了，換個打法！', sq: '重球來了，按住接得更穩！' }[k]; if (!T || save.d.tut[k] || this.demo) return false; save.d.tut[k] = 1; save.put(); this.say(T, 2.2); return false; }
  tut_(k, h, t) { if (save.d.tut[k] || this.demo) return false; save.d.tut[k] = 1; save.put(); const e = $('tut'); e.firstElementChild.innerHTML = ''; const b = document.createElement('b'), p = document.createElement('p'), s = document.createElement('small'); b.textContent = h; p.innerHTML = t; s.textContent = '點一下繼續'; e.firstElementChild.append(b, p, s); e.classList.remove('hide'); this.stop = true; this.tutT = 2.5; this.tutAt = performance.now(); this.fx.ink = 0; shared.uInk.value = 0; this.fx.flash = 0; this.fx.lines.k = 0; this.fx.lu.uK.value = 0; this.fx.lu.uFl.value = 0; return true; }

  // ---------------- every frame ----------------
  frame(dt) {
    const m = this.m, fx = this.fx, demo = this.demo; if (this.stop) { this.draw(0, 0); return; } for (let i = this.lips.length - 1; i >= 0; i--) if ((this.lips[i].t -= dt) <= 0) { const q = this.lips.splice(i, 1)[0]; q.a.mi.talk(q.lip); } if (m.over && !this.ended && !demo && m.state === 'point' && (m.skip && m.rt - m.stR > 1 || m.rt - m.stR > 13)) endMatch(this); for (let i = this.tm.length - 1; i >= 0; i--) if (!(this.tm[i].afterReplay && this.repB && this.rep.tracking) && (this.tm[i].t -= dt) <= 0) { const q = this.tm.splice(i, 1)[0]; q.fn(); } if (this.sm) { this.sm.l -= dt; m.tsWant = this.sm.v; if (m.state === 'point') m.ts = Math.min(m.ts, lerp(m.ts, this.sm.v, .5)); if (this.sm.l <= 0) { this.sm = null; m.tsWant = 1; } }
    if (this.dr) this.drFrame(); if (this.hd.on) this.hd.tick(dt); this.film.tick(dt); if (this.lu) { this.lineTick(dt); m.t += dt; m.rt += dt; } else if (screen !== 'vs') { if(!servicePause(m,dt)){roadTick(this,dt);m.update(dt);} } else { m.t += dt; m.rt += dt; } for (const e of m.ev.splice(0)) this.on(e); if(!this.ended)this.pointbook?.capture(m); const sdt = m.serviceBeat ? dt : Math.max(0, m.t - this.lastT); this.lastT = m.t; const b = m.ball; if (this.repB) { const R_ = this.rep; if (m.skip || !R_.update(dt, cam, this.repB)) { if (R_.chase && !m.skip) snd.replayImpact('land'); this.endRep(); } else {
      if(R_.finish)this.finishFX(R_);
      if (R_.justHit) { snd.replayImpact(R_.chase ? 'chase' : 'hit'); if (!R_.chase) { snd.roar(.6, { v: .5, at: .1 }); fx.shake = .5; fx.lines.want = .6; const q = this.repB; fx.ring(q.x, q.y, q.z, 2.2, .5, '#fffaf0', { n: V(0, 0, 1), jag: 1 }); } this.ballV.hit(0, .3, -R_.sp.s, .6); } if (R_.t > R_.tc + .10) fx.lines.want = 0; } }
    if (!this.repB) for (const p of m.players) { const q = this.an.get(p), k = fx.panels.find(o => o && o.l > .1 && o.camFn.only === q.c && o.camFn.look); q.camP = k ? k.cam.position : cam.position; const far = cam.position.distanceTo(q.c.wp[5]) * Math.tan(cam.fov * .008727); q.near = k || far < 1.7 ? 1 : far < 3.4 ? .6 : .3; } if (!this.repB) { this.beside(); for (const p of m.players) this.an.get(p).update(m.t, sdt, dt, m, b);
      for (const a of this.an.values()) if (a.S?.cp?.pat) finishPat(a, a.S.cp.pat);
      finishTeams(this,sdt);
      if (!demo && !this.lu) keepArms(this, sdt);
    } if (!this.repB) this.ref.update(m.t, sdt, b); if (!this.repB) this.display = this.inHands(m,b) || this.smash.present(b,this.inkMeet?.time===m.t ? this.inkMeet : null,dt);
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
    const m = this.m, fx = this.fx, b = this.repB || this.display || m.ball; if (dt && !this.repB) { this.dir.free = false; this.dir.update(dt, sdt, b); this.smash.frame(cam); const cut = this.dir.fade || this.fx.cut; if (this.dir.fade) { this.dir.fade = false; this.softCut(); } if (this.smash.fl) this.landT = 1;  this.dir.unblock(dt, cam, this.dir.name === 'line' ? this.lu && this.lu.L[this.lu.i] : this.dir.name === 'team' ? null : this.dir.o.p, this.arena.posts, cut); } else if (dt) { this.dir.free = true; cam.userData.approach=null; if (this.rep.tracking) {
      // The scorer is behind this camera. A line of sight back to her
      // would fade out receivers as we fly past the block.
      this.dir.seeT = b; this.dir.seeC = true;
      for(const c of this.rep.ch){
        const q=this.rep.finish;
        c.gone=false;c.fade(!q||q.visible(c,cam)?1:0,q&&!q.change?dt:9);
      }
    } else this.dir.unblock(dt, cam, this.rep.sp, this.arena.posts, this.rep.rt < .05); } staffView.y = H * renderer.getPixelRatio(); this.staff.update(sdt || dt * .3, dt, b, cam, this.dir.seeT, this.dir.seeC); this.ballV.m.visible = this.ballV.l.visible = this.ballV.sh.visible = !this.lu && screen !== 'vs'; this.ballV.update(b, this.repB ? dt * .3 : sdt, cam.position.distanceTo(V(b.x, b.y, b.z)), dt); this.ballV.u.uHot.value = lerp(this.ballV.u.uHot.value, b.tier > 1 ? .9 : 0, .3);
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
    if (dt) fx.update(dt, this.repB ? dt * .4 : sdt, cam, b); if (this.arena.floorM) { } renderer.info.reset(); if (this.smash.on) this.smash.update(dt); const low = !this.repB && this.smash.floor(cam, dt, H, W); if (this.landT && !low) { this.landT = 0; this.dir.cutNow = true; } if (low) for (const p of m.players) { const c = this.ch.get(p); c.fade(cam.position.distanceTo(c.wp[0]) < 1.6 ? 0 : 1, 9); } if (dt && !this.repB) this.focus.update(dt, this.lens(dt)); fx.renderPanels(); renderer.setRenderTarget(null); this.seeAll(); if (fx.covered()) { renderer.setClearColor(0xffffff, 1); renderer.clear(); renderer.setClearColor(0, 1); } else { if (this.focus.full) renderer.clear(); else this.arena.render(renderer, this.scene, cam); if (!this.repB && !low) this.focus.render(renderer, cam); } fx.drawOverlay(); if (this.ph && dt) this.develop(); if (dt) this.dir.keep();
  }
  // ---------- the touch: what every press looks like ----------
  // Everything stops for a blink, the page bursts behind her hands, the ball gives way; the better the timing, the longer and the bigger. Returns how long it holds.
  touch(k, e, o = {}) {
    const m = this.m, fx = this.fx, g = e.grade || 'g', q = { p: 1, g: .72, o: .42, b: .34, a: .34 }[g] ?? .5, K = { recv: [.10, .46, .85, 'recv'], dive: [.15, .55, 1.0, 'dive'], set: [.12, .30, .90, 'set'], jump: [.05, 0, .75, 'jump'], leap: [.05, 0, .80, 'block'], read: [.10, 0, .9, 'read'], block: [.13, .55, 1.0, 'block'], stuff: [.26, .62, 1.5, 'block'], foehit: [.06, .5, .85, this.away], foe: [.05, .42, .7, this.away], foedive: [.08, .5, .85, this.away] }[k], T = Math.max(K[0] * (.35 + .65 * q) * (o.hard ? 1.15 : 1), e.type==='recv' ? this.an.get(e.p)?.impact?.hold || 0 : 0), p = e.p, n = this.tn_ = this.tn_ || V();
    if (k === 'set' && o.to) n.set(o.to.x - o.pos.x, o.to.y - o.pos.y + 1.0, o.to.z - o.pos.z); else if (k === 'block' || k === 'stuff') n.set(0, .12, 1); else if (k === 'foehit') n.set(0, .35, -1); else n.set(0, .85, -.45 * p.s);
    if (k !== 'jump' && k !== 'leap' && k !== 'read') { m.ball.x = o.pos.x; m.ball.y = o.pos.y; m.ball.z = o.pos.z; } // the picture stands still at the very place of the touch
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
  keep_() { const f = this.fx, L = this.kp_ = this.kp_ || [f.bits.m, ...f.rings.map(q => q.m), ...this.ghosts.L.map(q => q.m), this.speed.m, this.swingInk.m]; return L; }
  // the air streams past whoever we are running with
  rush(live) {
    const m = this.m, fx = this.fx, h = m.hit, D = m.dig, b = m.beat; let p = null, k = 0; if (live && !this.smash.on && !this.smash.fl) { if (h && h.p.team === 0 && h.p.act.k === 'hit' && h.opt !== 'SV' && !h.swung && (h.p.act.run || h.zero)) { p = h.p; k = p.air ? (h.zero ? .8 : .22) : .85; } else if (D && D.def === 0 && D.b && D.b.p.act.k === 'recv' && b && b.kind === 'recv') { p = D.b.p; k = b.col === 'b' ? .9 : .55; } }
    const v = p ? Math.hypot(p.vx, p.vz) : 0; if (!p || !p.air && v < 2.6 && !(D && D.b && D.b.p === p && b?.col === 'b')) { fx.rushW = 0; return; } fx.rushW = k * (p.air ? 1 : clamp((v - 2.0) / 2.4, .35, 1));
    const c = V(p.x, p.y + .95, p.z).project(cam), T = Math.tan(cam.fov * .008727), F = fx.tu.uF.value, d = V(p.vx, p.air ? p.air.v * .4 : 0, p.vz); if (d.lengthSq() < .05) d.set(0, 0, -p.s); d.normalize().transformDirection(cam.matrixWorldInverse); const s = d.z < 0 ? 1 : -1, z = Math.max(.10, Math.abs(d.z)); F.set(c.x * .5 * cam.aspect, c.y * .5); fx.tu.uV.value.set(clamp(s * d.x / z / T * .5, -5, 5), clamp(s * d.y / z / T * .5, -5, 5)); fx.tu.uD.value = s;
  }
  // who is in the picture, and how big
  // who stands within arm's reach of whom
  beside() { const L = this.m.players; for (const p of L) { const c = this.ch.get(p); (c.near = c.near || []).length = 0; } for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const p = L[i], q = L[j]; if (Math.abs(p.x - q.x) > 1.3 || Math.abs(p.z - q.z) > 1.3) continue; const a = this.ch.get(p), b = this.ch.get(q); a.near.push(b); b.near.push(a); } }
  seeAll() { cam.updateMatrixWorld(); PM_.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); FR_.setFromProjectionMatrix(PM_); const k = 1.75 / (2 * Math.tan(cam.fov * .008727)) * H * renderer.getPixelRatio(); for (const c of this.all_ || (this.all_ = [...this.ch.values(), this.ref.c])) { const pos = this.repB && this.rep.tracking?.centres.get(c); SP_.center.copy(pos || c.wp[1]); SP_.radius = pos ? 1.65 : 1.35; c.view(k / Math.max(.4, cam.position.distanceTo(pos || c.wp[3])), FR_.intersectsSphere(SP_)); } if (this.dr) for (const p of this.m.teams[1].all) if (p.x > 50) this.ch.get(p).group.visible = false; }
  proj(x, y, z) { const v = this.fx.project(V(x, y, z).project(cam),cam); return [v.x * .5 + .5, v.y * .5 + .5, v.z]; }
  hud(dt) {
    const m = this.m, bt = m.beat, us = bt && !bt.done && this.smash.mode !== 'hold' ? bt : null, live = !this.repB && this.smash.mode !== 'hold';
    this.breathUI(); this.beatUI(); const shown = this.repB || this.display || m.ball; this.stripCover = W > H ? stripCover(W, H, this.proj(shown.x, shown.y, shown.z), this.stripCover) : 0; $('beats').classList.toggle('off', m.state === 'point' || !!this.stripCover); $('beats').style.visibility = this.smash.on || this.stripCover === 2 ? 'hidden' : '';
    if (this === G_) touch.tick(activeMatch(), !live);
    // where ball and hand will meet
    const at = us && (bt.kind === 'recv' ? bt.who.act.p : bt.kind === 'set' ? m.setPlan?.tgt : bt.kind === 'block' ? m.blk?.o?.pc : m.hit?.pc) || null; if (at) { const [sx, sy] = this.proj(at.x, at.y, at.z); this.rx = clamp(sx, .14, .86); this.ry = clamp(sy, .18, .86); this.fx.lu.uNc.value.set(this.rx, this.ry); }
    { const g = this.glint, L = us && ['recv', 'set', 'hit'].includes(bt.kind) && (!bt.rel || bt.rel.tap) && !bt.out && m.inRing(bt) ? -m.inputError(bt) : 9, a = clamp(1 - Math.abs(L - .015) / .125, 0, 1); g.visible = a > .02; if (g.visible) { const b = this.display || m.ball, [x, y] = this.proj(b.x, b.y, b.z), s = Math.min(W, H) * (.20 + .16 * a); g.position.set(x * W, y * H, 4); g.scale.set(s, s, 1); g.material.uniforms.uA.value = Math.min(1, a * 1.5); g.material.uniforms.uC.value.set(m.colour(bt) === 'y' ? '#ffc21e' : '#fff3a8'); } }
    // whoever is going to play the ball stands in a circle of light
    const who = us && bt.kind !== 'block' ? bt.who : null; this.mFoot.visible = !!who; if (who) { this.mFoot.position.set(who.x, .02, who.z); this.mFoot.scale.setScalar(1 + Math.sin(m.rt * 9) * .05); this.mFoot.material.color.set(bt.rel && !bt.rel.tap ? 0xff5436 : 0xffd36b); }
    // where the ball will land on our side
    const D = m.dig, dl = D && D.def === 0 && D.b; this.mLand.visible = this.mLandIn.visible = !!dl && !this.aimed; if (dl) { const q = D.path.at(D.tl); this.mLand.position.set(q.x, .021, q.z); this.mLandIn.position.copy(this.mLand.position); this.mLand.scale.setScalar(1 + (m.rt * 2.2 % 1) * .6); const c = D.out ? 0xffd36b : 0xff3b1f; this.mLand.material.color.set(c); this.mLandIn.material.color.set(c); if (D.out && !this.outSaid) { this.say('會出界，別碰！', 1.0); this.outSaid = true; } } else this.outSaid = false;
    // the way the ball would go if she let go now: white is free, yellow touches a hand, red runs into the wall
    const pv = us && (bt.kind === 'hit' || bt.kind === 'jump') ? m.preview() : null; this.mAim.visible = !!pv; this.path.visible = !!pv && bt.kind === 'hit' && m.hit?.opt !== 'SV'; if (pv) { const k = 1 - Math.exp(-dt * 24); this.ax = lerp(this.ax ?? pv.x, pv.x, k); this.az = lerp(this.az ?? pv.z, pv.z, k); this.mAim.position.set(this.ax, .022, this.az); const h_ = m.opt.level === 'hard', c = !h_ && pv.block > .8 ? 0xff4730 : !h_ && pv.block > .3 ? 0xffd36b : 0xffffff; this.aimO.material.color.set(c); this.aimI.material.color.set(c); this.mAim.rotation.y = m.rt * 1.6; this.mAim.scale.setScalar(1.05 + Math.sin(m.rt * 10) * .06); if (this.path.visible) this.dash(m.hit.pc, this.ax, this.az, c); } else this.ax = this.az = undefined;
    // the hitter the finger points at
    { const e = $('pickT'), pl = us && bt.kind === 'set' ? m.setPlan : null, k = pl && !bt.whiff ? m.setRoute(pl, (bt.way || bt.rel) ? m.setDirection(pl) : pl.suggested) : '', o = k && pl.opt[k]; e.classList.toggle('hide', !o); if (o) { const q = this.ch.get(o.p).wp[5], [x, y, z] = this.proj(q.x, q.y + .34, q.z); e.style.visibility = z > 1 ? 'hidden' : ''; if (this.pk !== o.p) { this.pk = o.p; e.textContent = o.p.d.name; } e.style.transform = `translate(${clamp(x * W, 44, W - 44).toFixed(1)}px,${clamp((1 - y) * H, 96, H * .74).toFixed(1)}px) translate(-50%,-100%)`; } else this.pk = null; }
    if (this.foe) this.foeAt(dt);
    { const n = m.dead && !this.repB && m.wantT === undefined ? m.tmo[0] : 0; if (n !== this.toN) { this.toN = n; const b = $('toB'); b.classList.toggle('off', !n); b.dataset.n = m.tmo[0]; } if (n && m.streak[1] >= 3 && m.state !== 'point') this.tut('tmo'); }
  }
  // her heart, and yours: two knocks in the ear, a shadow that closes in from the edges and lets go, a tap in the palm
  throb(k) { snd.heart(k); const q = $('pulse'); this.thr?.cancel(); this.thr = q.animate([{ opacity: 0 }, { opacity: .85 * k, offset: .10 }, { opacity: .34 * k, offset: .32 }, { opacity: .62 * k, offset: .44 }, { opacity: 0 }], { duration: 440 }); navigator.vibrate?.(k > .7 ? [14, 60, 9] : 9); }
  punch(k) { this.pz = (this.pz || 0) + k; } // the face in the corner jumps a step closer with every knock
  // What the thumb feels, and the one word that says how close it was.
  feel(e) {
    if (e.quiet || e.beat === 'jump') { if (e.grade === 'o') navigator.vibrate?.(8); return; } const gold = e.beat === 'hit' && e.col === 'y', k = gold ? 'gp' : { p: 'pf', g: 'gd', o: 'ok', b: 'bd' }[e.grade], L = $('gr'), rel = e.beat === 'block' ? { b: e.err < 0 ? '跳太早' : '跳太晚' }[e.grade] : null;
    L.textContent = rel || (gold ? '魂!!' : { p: '完美!', g: '好!', o: e.tap || e.err < 0 ? '早了' : '晚了', b: '' }[e.grade]); L.className = k; L.style.left = clamp((this.rx ?? .5) * W, 84, W - 84) + 'px'; L.style.top = clamp((1 - (this.ry ?? .5)) * H - 64, 120, H * .68) + 'px'; void L.offsetWidth; L.classList.add('in');
    snd.tick(e.grade, e.beat); navigator.vibrate?.(gold ? [90, 30, 160] : { p: 36, g: 24, o: 12, b: 8 }[e.grade]); if (gold) { this.fx.lu.uFc.value.set('#ffe9a8'); this.fx.flash = 1; } save.d.cal1 = +this.m.cal.toFixed(3);
  }
  dash(a, x, z, c) { const P = this.path.geometry.attributes.position, n = 22; let k = 0; for (let i = 0; i < n; i++) { const u0 = (i + .15 + (this.m.rt * 3 % 1) * .0) / n, u1 = (i + .62) / n; const pt = u => [lerp(a.x, x, u), lerp(a.y, .03, u) + Math.sin(u * Math.PI) * .22, lerp(a.z, z, u)]; const p = pt(u0), q = pt(u1), w = .036 + u0 * .034; for (const v of [[p, -w], [p, w], [q, -w], [q, -w], [p, w], [q, w]]) P.setXYZ(k++, v[0][0] + v[1], v[0][1], v[0][2]); } P.needsUpdate = true; this.path.material.color.set(c); }
}

// ---------------- input: tap the button, a word beside it, or simply anywhere ----------------
const input = { x: 0, y: 0, keys: {} }, pad = $('pad'), touch = new Touch({ $, save });
const subFrame = () => G_?.tF ? clamp((performance.now() - G_.tF) / 1000, 0, .034) : 0;
const activeMatch = () => G_ && !G_.demo && !G_.stop && !paused && screen === 'play' ? G_.m : null;
const RAY = new THREE.Raycaster(), FLOOR = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
function spot(x, y) { // the place on their floor under the thumb
  RAY.setFromCamera(new THREE.Vector2(x / W * 2 - 1, 1 - y / H * 2), cam); const q = RAY.ray.intersectPlane(FLOOR, new THREE.Vector3()); return q && q.z < -.8 && q.z > -9.6 && Math.abs(q.x) < 5 ? { x: clamp(q.x, -4.2, 4.2), z: clamp(q.z, -8.7, -2.2) } : null;
}
function tap(way) { snd.start(); const m = activeMatch(); if (!m) return; const was = m.state, n = m.ev.length; if (was === 'serveWait' && m.isHuman(m.serving)) touch.know('sv0'); m.down(subFrame(), way || null); if (was !== 'point') navigator.vibrate?.(8); return m.ev.length > n; }
let keyOwner=null;
function cancelInput(){
  keyOwner=null;
  touch.ids.clear();
  G_?.m?.cancelPress();
}
pad.addEventListener('pointerdown', e => {
  const m=activeMatch();
  if (!m || e.button!==0 || keyOwner || touch.ids.size) return;
  const [x,y]=toStage(e), way=touch.at(e);
  const aim=!way && !touch.onAct(e) && m.hit?.opt==='SV' && !m.hit.swung &&
    !m.hit.aimLocked && m.isHuman(m.hit.p.team) && spot(x,y);
  const input=way || (aim ? {pt:aim} : null);
  touch.start(e.pointerId,x,y,input);
  pad.setPointerCapture?.(e.pointerId);
  tap(input);
});
pad.addEventListener('pointermove', e => {
  const m=activeMatch();
  if (!m || !touch.ids.has(e.pointerId) || m.hit?.aimLocked) return;
  const [x,y]=toStage(e), k=touch.move(e.pointerId,x,y);
  if(k)m.slide(k,subFrame());
});
pad.addEventListener('pointerup', e => {
  if (touch.end(e.pointerId)) activeMatch()?.up(subFrame());
});
for (const k of ['pointercancel','lostpointercapture']) pad.addEventListener(k,e=>{
  if(touch.end(e.pointerId))cancelInput();
});
addEventListener('blur',cancelInput);
addEventListener('contextmenu',e=>e.preventDefault());
const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };
addEventListener('keydown', e => {
  if(e.repeat)return;
  const w=KEY[e.code];
  if(w || ['Space','Enter','KeyJ'].includes(e.code)){
    if(!$('tut').classList.contains('hide'))return closeTut();
    if(screen==='vs' && G_?.lu)G_.lu.skip=true;
    const m=activeMatch();
    if(!m||touch.ids.size)return;
    e.preventDefault();
    if(w && (!touch.M?.[w] || touch.M[w][2]))return;
    if(keyOwner){
      if(w&&!m.hit?.aimLocked)m.slide(w,subFrame());
      return;
    }
    keyOwner=e.code;
    touch.press(w||null); tap(w||null);
  }
  if(e.code==='KeyT')$('toB').click();
  if(e.code==='Escape'||e.code==='KeyP')togglePause();
});
addEventListener('keyup', e=>{
  if(keyOwner!==e.code)return;
  keyOwner=null; activeMatch()?.up(subFrame());
});
function closeTut() { if (!G_ || performance.now() - (G_.tutAt || 0) < 450) return; $('tut').classList.add('hide'); G_.stop = false; } $('vs').addEventListener('pointerdown', () => { snd.start(); if (G_?.lu && G_.lu.t > .3) G_.lu.skip = true; }); $('tut').addEventListener('pointerdown', () => { snd.start(); closeTut(); });

for (const k of ['pointerup', 'click', 'touchend']) addEventListener(k, () => { if (!snd.ctx || snd.ctx.state !== 'running') snd.start(); }, { capture: true, passive: true });

// ---------------- screens ----------------
let rival = RIVALS.find(r => !save.d.won[r]) || 'crown', busy = false;
const portraits = {}, STAR = { gale: 'ace', iron: 'i_wall', bolt: 'b_spark', crown: 'c_queen' };
// Match the live rig at full detail. On the phone, reuse the stills so
// browsing seven cards doesn't compile seven line and hair materials.
async function portrait(id) {
  if (!portraits[id] && !edited(TEAMS[id].cap || STAR[id]) && !(DEV && Q.has('bakeCards'))) {
    const image=new Image();
    image.decoding='async';
    image.src='assets/star_'+was(id)+'.webp';
    try {
      await image.decode();
      if (image.naturalWidth===560 && image.naturalHeight===760) portraits[id]=image;
    } catch { /* intermittent network or older browser: draw the same pose */ }
  }
  if (!portraits[id]) {
    const star = TEAMS[id].cap || STAR[id], c = await figure(star, id), scene = new THREE.Scene();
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
  squad.src=''; show('pick'); six_();pickFormat($('format'),save,()=>snd.tap());
  const L=$('lanes');
  const mark=()=>{
    for(const b of L.children){
      const active=b.dataset.id===rival;
      b.classList.toggle('sel',active);
      b.setAttribute('aria-pressed',active);
    }
    for(const e of $('lv').children)e.classList.toggle('on',e.dataset.l===save.d.lv);
    $('lvT').textContent={easy:'時間放得慢，發亮的字就是好選擇。',normal:'對手會記住你愛打什麼，偶爾用肩膀騙你。',hard:'判定圈更短，對手更常做假動作。'}[save.d.lv]||'';
  };
  L.replaceChildren(...RIVALS.map(id=>{
    const T=TEAMS[id], b=document.createElement('button');
    b.className='lane'; b.dataset.id=id;
    b.style.backgroundColor=INK[id];
    const d=document.createElement('div'), h=document.createElement('h2'), s=document.createElement('small');
    h.textContent=T.name;
    const paused=resumeOf(save.d,id,{});
    s.textContent=paused?'續打　'+setLabel(paused):joinedTeam?levelLabel(encounter(growth,id,{})):T.tag;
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
const encore=new Encore({ $,snd,renderer,figure,size:()=>[W,H],save });
const cine = new Cinema({ $, show, snd, renderer, cam, size: () => [W, H], figure, preload: () => preload(['gale', 'iron']), gift: (S, i, cap) => gift(S.ask.a[i], cap) });
// a scene takes the stage for itself: the title picture (or the match that has just ended) makes room for it
async function scene(S, o) { titleOff(); if (G_) { G_.dispose(); G_ = null; } try {
    const r=await cine.play(S,o),id=filmId(S);
    if(id&&!o?.chapter&&!cine.skipped){
      if(id.kind!=='event'||r>=0||o?.replay)
        await encore.play({...id,option:r>=0?r:o?.choice||0},!!o?.replay);
    }
    return r;
  } finally { cam.clearViewOffset(); } }
function gift(A, cap) { const L = growth.give(A.xp || {}), g = document.createElement('span'); g.className = 'fG'; for (const q of L) { const e = document.createElement('i'); e.textContent = `${PLAYERS[q.k].name} 經驗 +${q.n}${q.to.lv > q.from.lv ? `　升到 ${q.to.lv} 級！` : ''}`; g.append(e); } for (const k in A.bond || {}) { bond.add(k, A.bond[k]); } if (A.bond) { const e = document.createElement('i'); e.className = 'h'; e.textContent = '默契變好了'; g.append(e); } cap.append(g); snd.stamp?.(4); }
let world = null;
const comic = new Comic({ $, show, snd, renderer, figure, size: () => [W, H] });
// ---- who starts: magnets on the coach's board ----
let board = null, sixFrom = 'pick'; function openSix(from) {
  if (from) sixFrom = from; show('six'); const info = k => { const e = $('sCard'); e.replaceChildren(card(k || 'me', squad.form)); }; board = new Board({ six: squad.six, slots: squad.six.map((_, i) => (i + 6 - squad.turn) % 6 + 1), off: squad.off(), form: squad.form, sta: joinedTeam ? k => save.d.saga?.sta?.[k] ?? 1 : undefined, free: true, at: toStage, tick: () => snd.tap(), snd: () => snd.card(.7), pick: k => { if (k) { info(k); snd.tap(); } }, change: () => squad.set(board.six, (6 - (board.slots[0] - 1)) % 6) }); $('sBoard').replaceChildren(board.el); info(board.six[board.slots.indexOf(1)]);
}
$('bSix').onclick = () => { snd.start(); snd.tap(); openSix('pick'); }; $('sBack').onclick = $('sOk').onclick = () => { snd.go(); if (typeof sixFrom === 'function') return sixFrom(); if (sixFrom === 'title') show('title'); else if (sixFrom === 'lg') lgp.show(); else { show('pick'); six_(); } }; $('sTurn').onclick = () => { board?.turn(); const k = board.six[board.slots.indexOf(1)]; $('sCard').replaceChildren(card(k, squad.form)); }; $('sReset').onclick = () => { squad.set(TEAMS.gale.six, 0); snd.tap(); openSix(); };
// ---- the scrapbook ----
snd.onHear = n => { if (G_ && !G_.demo) book.hear(n); };
// A draft has no squad or career yet. Saving just its appearance must
// never cause boot to treat it as a signed player or clear story progress.
const draftKey='zerospike.creator.draft.v1';
let draft=fresh(), editor, creating=false;
if (!save.d.me) {
  try {
    const saved=JSON.parse(localStorage.getItem(draftKey)||'null');
    if (saved) draft=readDraft(draft,saved);
  } catch {}
}
function openStudio(fromCreator=false,section='face') {
  creating=fromCreator;
  if (!creating && !joinedTeam) mugOf();
  editor ??= studio({ root:$('studio'), renderer, make:figure, at:toStage,
    self:()=>creating?creator.me:joinedTeam?save.d.me:draft,
    saveSelf(edit,photo) {
      const me=this.self(), sculpt=cleanEdit(edit);
      const next={...me,sculpt};
      if (joinedTeam && !creating) localStorage.setItem('zerospike',JSON.stringify({...save.d,me:next}));
      else if(!joinedTeam && !creating) localStorage.setItem(draftKey,JSON.stringify(next));
      me.sculpt=LOOKS.me.sculpt=sculpt;
      if (!joinedTeam && !creating) draft=me;
      if(creating)creator.remember();
      else if (photo) { ++mugVersion; setMine(photo); } else mugOf();
      return sculpt;
    },
    change(key,id) {
      for(const [p,a] of world?.an || []) if(p.key===key)a.c.refit(lookOf(key));
      if ((TEAMS[id].cap || STAR[id]) === key) delete portraits[id];
      refreshFaces(key);
    },
    exit() {
      V_ = null;
      show(creating?'make':'title');
      if(creating){creator.draw(true);creator.look();creator.fit();}
      else $('bRosterEdit')?.focus({preventScroll:true});
    }
  });
  show('studio'); V_=editor; editor.open(creating,section);
}
$('bStudio').onclick=()=>{
  snd.start();snd.tap();
  creator.open(joinedTeam?save.d.me:draft,()=>{
    world.view='title';show('title');$('bStudio').focus({preventScroll:true});
  },!joinedTeam);
};
let albumBack = null; const album = new Album({ $, show, snd, save, book, bond, at: toStage, disc: n => disc(n), arena: () => T_?.arena, home: () => { cam.clearViewOffset(); albumBack ? albumBack() : show('title'); }, booth: () => new Booth(renderer, cam, figure, () => [W, H]), live: b => { V_ = b; }, load: t => Promise.all([loadMotion(), ...crew(t).map(k => loadModel(styleOf(k)))]), read: k => scene(STORIES[k], { replay: 1 }) });
const locker = new Locker({ $, show, snd, growth, cardUp:()=>joinedTeam&&tale.t?tale.t.pro.up(growth):growth.up(), home: () => show('title'), pic: async (P, w, h) => { await preload(['gale']); return comic.one(P, w, h); } });
// ---- the practice court ----
async function startDrill(kind, o) { const id = kind === 'dig' ? RIVALS[Math.random() * RIVALS.length | 0] : 'iron'; await startMatch(id, { drill: kind, quick: 1, target: 999, level: kind === 'dig' ? 'easy' : 'normal', ...(o || {}) }); show(''); }
const CUPS = ['', '銅牌', '銀牌', '金牌'], disc = n => `<svg viewBox="0 0 44 56"><path d="M10 0h9l6 20-9 4zM34 0h-9l-6 20 9 4z" fill="${n ? '#ff5436' : '#c9d6de'}"/><circle cx="22" cy="36" r="18" fill="${['#dfe8ee', '#d08a4e', '#b9c6d2', '#ffc832'][n]}"/><circle cx="22" cy="36" r="13" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="2.5"/><path d="m22 27 2.700 5.600 6.100.8-4.500 4.300 1.100 6.100-5.400-2.900-5.400 2.900 1.100-6.100-4.500-4.300 6.100-.8z" fill="${n ? '#fff' : '#c9d6de'}"/></svg>`;
function endDrill(g) {
  if (g.ended) return; g.ended = true; if(g.o.end)tally(save.d.saga,g); const D = g.dr, K = D.kind, S = save.d.prac = save.d.prac || {}, old = S[K] || 0, neu = D.score > old, m = medalOf(K, D.score), R = $('dres'); if (neu) { S[K] = D.score; save.put(); } $('dr').classList.add('hide'); show('dres'); const M = DRILLS[K].medal, nx = M[m]; R.replaceChildren(); const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; R.append(e); return e; }; const q = el('div', 'md' + (m ? ' on' : '')); q.innerHTML = disc(m); el('h1', '', m ? CUPS[m] + '！' : '時間到'); el('p', 'big', `${D.score} ${DRILLS[K].unit}`); el('p', 'nt', neu && old ? `新紀錄，比上次多 ${D.score - old} ${DRILLS[K].unit}` : `最佳 ${Math.max(old, D.score)} ${DRILLS[K].unit}`); if (nx) el('p', 'nt', `再 ${nx - D.score} ${DRILLS[K].unit}就有${CUPS[m + 1]}`); const r = document.createElement('div'); r.className = 'row'; const bt = (t, f, alt) => { const b = document.createElement('button'); b.className = 'go' + (alt ? ' alt' : ''); b.textContent = t; b.onclick = () => { snd.go(); f(); }; r.append(b); }; { if(g.road?.credit)el('p','pDrill','章節訓練 +'+Math.round(g.road.credit.value)+' 秒');const trust=g.o.end&&tale.t?.pro.drill(K,D.score,m);if(trust)el('p','pDrill','新獎牌　教練信任 +'+trust);const T = save.d.saga?.trio || ['ace', 'setter', 'quick'], n = [12, 24, 36, 50][m]; R.append(gainRow(growth.give(earn(g,Object.fromEntries(T.map(k => [k, n])))), 0)); } bt('再一次', () => startDrill(K, g.o.end ? { end: g.o.end } : null)); if (g.o.end) bt('回鎮上', () => home.wipe(g.o.end), 1); else bt('換項目', () => { toTitle(); openPrac(); }, 1); R.append(r); snd.whistle(1); snd.word(neu && old ? 'prac_coach_4' : 'prac_coach_3', .95, .5); if (m) { snd.fanfare(true); }
}
const poster = {}; async function drillPic(k) { // what each exercise looks like, drawn from the players
  if (poster[k]) return poster[k]; await preload(['gale']); const P = { serve: { k: 'xia', yaw: 24, s: '0 up.t.five up.u.five n-14 p-6', f: 'focus', at: [.3, 2.7, .3], fr: [.05, 1.62, 1.35] }, dig: { k: 'libero', yaw: -22, s: '0 lo.a.fist lo.a.fist h26 p14 n-12 d.16', f: 'grit', at: [-.4, 1.7, 1.4], fr: [0, 1.13, 1.20] }, set: { k: 'setter', yaw: 16, s: '0 fh.T.claw fh.T.claw n-14 p-4', f: 'oh', at: [.2, 2.4, .5], fr: [0, 1.58, 1.20] } }[k]; return poster[k] = await comic.one(P, 260, 210);
}
function openPrac() { show('prac'); const B = $('pList'), S = save.d.prac || {}; B.replaceChildren(...Object.keys(DRILLS).map(k => { const C = DRILLS[k], b = document.createElement('button'), t = document.createElement('div'), h = document.createElement('h3'), p = document.createElement('p'), s = document.createElement('span'); b.className = 'dc ' + k; b.style.setProperty('--c', C.c); h.textContent = C.n; p.textContent = C.how; s.className = 'bst'; s.innerHTML = disc(S[k] ? medalOf(k, S[k]) : 0); s.append(S[k] ? `最佳 ${S[k]} ${C.unit}` : '還沒練過'); t.append(h, p, s); b.append(t); b.onclick = () => { snd.start(); snd.go(); startDrill(k); }; drillPic(k).then(c => { if (b.isConnected && !b.querySelector('canvas')) { const q = document.createElement('canvas'); q.width = c.width; q.height = c.height; q.getContext('2d').drawImage(c, 0, 0); b.prepend(q); } }).catch(() => {}); return b; })); }
$('rBack').onclick = () => { snd.tap(); show('title'); };
// ---- the season ----
const league = new League(save), story = async id => { const seen = save.d.seen = save.d.seen || {}; if (!id || seen[id]) return; await scene(STORIES[id]); seen[id] = 1; growth.give(Object.fromEntries(STORIES[id].pair.map(k => [k, 30]))); };
// after a match somebody may still be around: a small scene with a question. The better the lounge, the more often. Nobody tells the same thing twice before everything has been told.
const evening = async (must, o) => { const E = growth.d.ev, all = Object.keys(EVENTS), left = all.filter(k => !E[k]); if (!must && Math.random() > growth.lounge) return; if (!left.length) for (const k of all) delete E[k]; const L = left.length ? left : all, id = L[Math.random() * L.length | 0]; E[id] = 1; save.put(); await scene(EVENTS[id], o); };
const lgp = new LeaguePage({ $, show, snd, squad, league, portrait, story, photo: async (w, h) => { await preload(['gale']); return comic.photo(w, h); }, at: () => screen, home: () => show('title'), six: () => openSix('lg'), play: (id, o) => startMatch(id, o), keep: (c, d) => { if (d.kept) return; d.kept = 1; save.put(); photos.add({ u: c.toDataURL('image/jpeg', .82), c: `第 ${d.n} 季總冠軍`, d: `${new Date().toLocaleDateString('zh-TW')}　企業聯賽` }); } });
// the six who start, small, beside the button
const six_ = () => { $('sixF').replaceChildren(...squad.six.map(k => face(k))); };
$('lv').onclick = e => { const l = e.target.dataset.l; if (l) { save.d.lv = l; save.put(); openPick.mark(); snd.tap(); } };
$('pBack').onclick = () => { snd.tap(); show('title'); }; let howFrom = 'title';
home = new Home({ $, snd, me: () => joinedTeam ? save.d.me : null, saga: () => tale().ticket(), on: () => !!save.d.snd, open: { roster: () => openStudio(), go: () => joinedTeam ? openTown() : creator.open(draft), fresh: () => { try { localStorage.removeItem(draftKey); } catch {} for (const k of ['me', 'saga', 'rpg', 'six', 'turn', 'form', 'bond', 'seen', 'stk', 'prac', 'won', 'clubLockers','contests']) delete save.d[k]; save.d.won = {}; save.put(); location.reload(); }, how: () => { howFrom = 'title'; show('how'); }, sound: () => $('uSnd').click() } });
const creator = new Creator({ $, snd, show, world: getWorld, studio: section => openStudio(true, section), remake:(t,accept)=>world.remake(world.hero,t,accept),
  draft(me){
    try{localStorage.setItem(draftKey,JSON.stringify(me));return true;}catch{return false;}
  },
  saveDraft(me){
    localStorage.setItem(draftKey,JSON.stringify(me));
    draft=structuredClone(me);
    mugOf();
  },
  async saveLook(me){
    localStorage.setItem('zerospike',JSON.stringify({...save.d,me}));
    save.d.me=me;
    await mugOf();
  },
  async thumbnail(){
    const c=await figure('me','gale');
    try{
      const S=new THREE.Scene(),h=PLAYERS.me.h,L=lens(0,h-.12,1.75,0,h-.155,0,19);
      S.background=new THREE.Color('#d6f4f9');S.add(c.group);
      strike(c,'me',{t:.6,yaw:-7,cam:L.position,face:'smile'});c.upload();
      return snap(renderer,S,L,144,148).toDataURL('image/jpeg',.91);
    }finally{c.free();}
  },
  back: () => { draft = creator.me; world.view = 'title'; show('title'); }, done: async me => { save.d.me = me; for (const k of ['saga', 'rpg', 'six', 'bond', 'seen', 'clubLockers','contests']) delete save.d[k]; growth.d = save.d.rpg = {}; growth.wipe(); bond.d = save.d.bond = {}; tale.t = null; signOn(me); save.put(); try { localStorage.removeItem(draftKey); } catch {} home.wipe(async () => { show('load'); await mugOf(); titleOff(); openTown(); }); } });
// from here on her team is ours
function signOn(me) { join(me); joinedTeam = true; growth.check(); squad.check(); }
// her portrait for all the menus
let mugVersion=0;
async function mugOf() {
  const n=++mugVersion;
  let c;
  try {
    c = await figure('me','gale');
    if (n!==mugVersion) return;
    const S=new THREE.Scene();
    S.add(c.group); const h = PLAYERS.me.h, L = lens(.05, h - .10, 1.75, 0, h - .16, 0, 21); strike(c, 'me', { t: .6, yaw: -10, cam: L.position, face: 'smile' }); c.upload(); setMine(snap(renderer, S, L, 180, 200).toDataURL('image/png'));
  } catch (e) { console.warn('mug',e); }
  finally { c?.free(); }
}
$('hOk').onclick = () => { snd.tap(); show(howFrom); }; $('bStart').onclick = () => { snd.start(); snd.go(); startMatch(rival); };
$('menuB').onclick = () => { snd.tap(); togglePause(); }; const askTime = () => { if (!G_ || G_.demo || paused || G_.stop || screen !== 'play') return; snd.start(); if (G_.m.askTimeout(0)) snd.go(); }; $('toB').onclick = askTime; $('huddle').addEventListener('pointerdown', e => { if (e.target.closest('.sheet')) return; G_?.hd.tap(); }); $('uGo').onclick = () => { snd.tap(); togglePause(); }; $('uHow').onclick = () => { howFrom = 'pause'; show('how'); }; $('uEnd').onclick = () => { if(G_?.series&&!G_.ended){
    if(['preServe','serveWait'].includes(G_.m.state))checkpoint(G_,save.d);
    if(!save.put()){$('uEnd').textContent='空間不足，離開不存檔';if(!G_.warnQuit){G_.warnQuit=true;return;}}
  }
  const D = G_?.dr, L = G_?.o.league, X = G_?.o.street?.end || G_?.o.end; paused = false; if (X) { home.wipe(() => X({ quit: 1 })); return; } toTitle(); if (D) openPrac(); else if (L) lgp.show(); }; $('uSnd').onclick = () => { save.d.snd ^= 1; snd.setOn(!!save.d.snd); lbl(); save.put(); }; $('uMus').onclick = () => { save.d.mus ^= 1; snd.setMusic(!!save.d.mus); lbl(); save.put(); }; const lbl = () => { $('uSnd').textContent = '聲音：' + (save.d.snd ? '開' : '關'); $('uMus').textContent = '音樂：' + (save.d.mus ? '開' : '關'); }; snd.on = !!save.d.snd; snd.music = !!save.d.mus; lbl();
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
function togglePause() { cancelInput(); touch.hide(); if (!G_ || G_.demo || (screen !== 'play' && screen !== 'pause')) return; paused = !paused; if (paused) { $('uEnd').textContent=G_.series?'存檔離場':'離開比賽';snd.turnBall(null); cameraButton(); reportPace(); } pace.reset(null); show(paused ? 'pause' : ''); } document.addEventListener('visibilitychange', () => { if (document.hidden && G_ && !G_.demo && screen === 'play' && !paused) togglePause(); });
const bar = $('load').querySelector('.bar i');
async function startMatch(id, o = {}) {
  if (busy) return; busy = true; snd.more();
  if (snd.arenaVoice && snd.ctx) snd.calls.preparePA();
  show('load'); bar.style.width = '4%'; await preload(['gale', id], p => bar.style.width = 4 + p * 92 + '%'); if (G_) { G_.dispose(); G_ = null; } titleOff(); const g = await new Game(id, o).build(); G_ = g; resize(); paused = false; $('tut').classList.add('hide'); const T = TEAMS[id]; for (const [k, t] of [['sA', 'gale'], ['sB', id]]) { $(k).style.setProperty('--c', TINT[t][0]); $(k).lastElementChild.textContent = TEAMS[t].short; } g.setScore(g.m.score); showEnds(g); $('mp').classList.add('hide'); $('cap').classList.add('hide'); $('say').classList.add('hide'); g.grades = [0, 0, 0, 0]; busy = false;
  if(g.series){
    const continuing=g.series.live||g.series.sets.length;
    checkpoint(g,save.d);save.put();
    if(continuing){
      snd.start();snd.away=id;show('');
      g.dir.shot(g.m.serving?'serveThem':'serveUs',{p:g.m.server,force:true},true);
      g.say('第 '+(g.series.sets.length+1)+' 局　'+(g.m.serving?'對手':'我方')+'發球',1.6);
      return g;
    }
  }
  if (o.quick) { show(''); return g; } // opening face-off: both aces in slanted panels
  show('vs'); $('hud').classList.add('hide'); const v = $('vs'); v.replaceChildren(); for (const t of [TEAMS.gale.name, T.name]) { const h = document.createElement('h2'); h.textContent = t; v.append(h); } const b = document.createElement('b'); b.textContent = 'VS'; v.append(b); const A = g.m.teams[0].rot[1], star = g.m.teams[1].rot.find(p => p.d.star && p.role !== 'S') || g.m.teams[1].rot[1], L = W > H; g.vs = [A, star]; for (const [p, y] of [[A, Math.PI], [star, 0]]) { p.act = { k: 'pose', t0: g.m.t + (p === A ? .42 : .60), v: 0, on: true, still: true }; p.goal.face = y; p.yaw = y; g.an.get(p).placeFeet(); } g.m.hold = true; g.vsT = 2.3; g.fx.panel(0, L ? [[0, 1], [.60, 1], [.40, 0], [0, 0]] : [[0, .47], [1, .56], [1, 0], [0, 0]], 2.4, PANEL.body(g.ch.get(A), Math.PI + .35, 1.7, '#ff6a4d', true), { from: L ? 'left' : 'bottom' }); g.fx.panel(1, L ? [[.62, 1], [1, 1], [1, 0], [.42, 0]] : [[0, 1], [1, 1], [1, .58], [0, .49]], 2.4, PANEL.body(g.ch.get(star), .35, 1.7, T.col.main, true), { from: L ? 'right' : 'top' }); snd.start(); snd.more(); snd.away = id; snd.whoosh(1, true); if (o.final) snd.pa('final', .3); snd.pa('vs_' + id, o.final ? 1.6 : .35); g.later(.17, () => { snd.floor(1); g.fx.shake = 1; }); g.later(2.3, () => g.lineUp()); return g;
}
// the winners take their places for the picture behind the result, and go on celebrating
function podium(g, best) {
  const m = g.m; { const s = best.team ? -1 : 1, T = m.teams[best.team].all.filter(p => p !== best && p.on), cx = clamp(best.x, -2.2, 2.2), cz = s * 4.4, A = [-2.35, -1.62, 3.02, 1.70, 2.42, .0]; best.x = cx; best.z = cz; m.cancel?.('react'); for (const [i, p] of [[-1, best], ...T.map((p, i) => [i, p])]) { if (i >= 0) { const a = A[i % 6], r = 1.12 + (i % 2) * .24; p.x = cx + Math.sin(a) * r; p.z = cz + s * Math.cos(a) * r; } p.y = 0; p.air = null; p.vx = p.vz = 0; p.down = -9; p.goal.x = p.x; p.goal.z = p.z; p.goal.face = 'cam'; p.yaw = s > 0 ? 0 : Math.PI; p.act = { k: 'joy', t0: m.t - .25 - Math.random() * .4, v: i < 0 ? .9 : (i * .37 + .2) % 1, star: i < 0 }; g.an.get(p).placeFeet(); } m.heroAt = { x: cx, z: cz };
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
}
function endMatch(g) {
  if (g.st && !g.ended) return endStreet(g); $('res').classList.remove('town_');
  if (g.ended) return; g.ended = true; g.repDone = null; g.fx.clearPanels(1); g.endRep();
  if(!finishSet(g,save.d)){
    g.stop=true;g.m.hold=true;show('res');$('hud').classList.add('hide');
    interval(g,{root:$('res'),squad,save,snd,toStage,
      next:()=>startMatch(g.away,{...g.o,quick:1}).catch(err=>{
        busy=false;console.warn(err);if(g.o.end)g.o.end({quit:true,failed:true});else toTitle();
      }),
      leave:()=>g.o.end?home.wipe(()=>g.o.end({quit:1})):toTitle()});
    return;
  }
  const m = g.m, win = m.score[0] > m.score[1], s = m.stats, k = {}; if (win) { save.d.won[g.away] = 1; save.put(); } let after = null; if (g.o.saga) squad.newDay(); else if (g.o.league) { after = league.done(m.score, m.teams[0].rot.map(p => p.key), m.brain[1].share()); } else squad.newDay(); // what the evening was worth: everybody gets something, the ones on the bench a little less, and whoever did something fine a little more
  const pay = (win ? 1 : .6) * ({ easy: 1, normal: 1.15, hard: 1.3 }[m.opt.level] || 1) * (g.o.final ? 1.5 : 1), got = {}; { const on = new Set([...m.teams[0].rot, m.teams[0].lib, ...(m.teams[0].off?.keys?.() || [])].map(p => p.key || p)); for (const k of HOME) got[k] = (on.has(k) ? 90 : 36) * pay + (g.xp[k] || 0); }
  const report=g.pro?.finish(g,win);
  if(report&&g.series)report.sets=g.series.sets;
  if(report&&m.opt.duelLevel)report.level=m.opt.duelLevel.target;
  if(g.o.saga&&g.pro)tale.t.settleOfficial(g,win);
  if(report){got.me+=report.xp;if(report.partner)bond.add(report.partner,report.bond);}
  const grown = growth.give(earn(g,got)), cash = (report?.cash||0) + Math.round(((g.o.league || g.o.saga ? win ? 100 : 50 : win ? 60 : 30) + (g.o.final && win ? 150 : 0)) / 5) * 5; growth.d.money += cash; save.put();
  const stk = book.earn(g.away, win); book.dirty = 1; book.put(); g.keepPics(); snd.fanfare(win); const announced = snd.pa((g.o.final ? 'champ_' : 'win_') + (win ? 'gale' : g.away), 1.0);
  if (after && !after.fin) g.later(Math.max(2.4, announced + .18), () => snd.word(win ? 'lg_coach_0' : 'lg_coach_1', .8));
  show('res'); $('hud').classList.add('hide'); const best = m.teams[win ? 0 : 1].rot.slice().sort((a, b) => (b.kills || 0) - (a.kills || 0))[0]; podium(g, best);
  g.dir.hold = 0; g.dir.queue = []; g.dir.shot('win', { p: best, w: win }, true); m.hold = true; const R = $('res'), nx = RIVALS[RIVALS.indexOf(g.away) + 1]; R.replaceChildren(); const el = (t, x, c) => { const e = document.createElement(t); if (x !== undefined) e.textContent = x; if (c) e.className = c; R.append(e); return e; }; el('h1', win ? '勝利！' : '惜敗'); el('div', `${m.score[0]} : ${m.score[1]}`, 'big'); if(g.series)el('div',resultLine(g.series),'setLine'); const tb = el('table'); for (const [a, b] of [['扣球得分', s.kills[0]], ['攔網得分', g.blockPoints], ['發球得分', s.aces[0]], ['完美出手', s.perfect], ['最長來回', s.longest]]) { const tr = tb.insertRow(); tr.insertCell().textContent = a; const c = tr.insertCell(), bb = document.createElement('b'); bb.textContent = b; c.append(bb); } if (!win) el('p', TEAMS[g.away].hint + '。'); if (stk.length) { const q = el('div', undefined, 'gift'); q.append(...stk.map(k => face(k))); const t = document.createElement('span'); t.textContent = `拿到貼紙：${stk.map(k => PLAYERS[k].name).join('、')}`; q.append(t); } const r = document.createElement('div'); r.className = 'row'; const bt = (t, f, alt) => { const b = document.createElement('button'); b.className = 'go' + (alt ? ' alt' : ''); b.textContent = t; b.onclick = f; r.append(b); }; const nm = document.createElement('p'); nm.innerHTML = ''; nm.textContent = `${win ? '最佳球員' : '對手王牌'}　${best.d.name}　${best.d.pos}　${best.kills || 0} 分`; nm.style.cssText = 'font:400 17px/1.2 var(--b)'; R.insertBefore(nm, tb);reportCard(R,report); R.append(gainRow(grown.sort((a, b) => (b.to.lv - b.from.lv) - (a.to.lv - a.from.lv) || b.n - a.n), cash)); if (g.o.saga) bt('繼續', () => { snd.go(); home.wipe(() => g.o.end({ won: win, sta: g.breath() })); }); else if (after) bt('回聯賽', async () => { const id = lgp.comic(), told = id && !(save.d.seen || {})[id]; if (told) await story(id); else await evening(); if (G_) { G_.dispose(); G_ = null; } titleOn(); lgp.show(after); }); else if (win && nx) bt('下一隊', async () => { rival = nx; await evening(0, { next: 1 }); startMatch(nx); }); else bt(win ? '再打一次' : '再挑戰', () => startMatch(g.away)); if (!after && !g.o.saga) bt('換對手', async () => { await evening(); toTitle(); openPick(); }, 1); if (growth.open() && !g.o.saga) { bt('去升級', () => { const L = after; toTitle(); locker.show(L ? () => { story(lgp.comic()).then(() => lgp.show(L)); } : null); }, 1); r.lastChild.classList.add('new'); } R.append(r); show('res');
  reviewButton(R,g.pointbook,()=>snd.tap());
}
// three against three starts where one stands: everybody who plays is there already
async function startStreet(away, st) {
  await Promise.all([loadMotion(),loadCrowd(), loadModel('ref', 'body_polo'), ...[...st.us, ...st.them].filter(k => !st.body.has(k)).slice(0, 0).map(k => loadModel(styleOf(k)))]); titleOff(); if (G_) { G_.dispose(); G_ = null; }
  const g = await new Game(away, { street: st, sta: st.sta, quick: 1, target: 99, level: st.level, seed: st.seed }).build(); G_ = g; resize(); paused = false; $('tut').classList.add('hide'); snd.empty = true; const T = TEAMS[away]; for (const [k, c, n] of [['sA', TINT.gale[0], TEAMS.gale.short], ['sB', TINT[away]?.[0] || T.col.main, T.short]]) { $(k).style.setProperty('--c', c); $(k).lastElementChild.textContent = n; }
  if(st.role==='trial'){
    for(const [k,c,n] of [['sA','#224681','藍隊'],['sB','#d83b50','紅隊']]){
      $(k).style.setProperty('--c',c);$(k).lastElementChild.textContent=n;
    }
  }
  showEnds(g);g.setScore([0, 0]); for (const k of ['mp', 'cap', 'say']) $(k).classList.add('hide'); g.grades = [0, 0, 0, 0]; await wipe(() => show('')); return g;
}
function endStreet(g) {
  g.ended = true; g.repDone = null; g.fx.clearPanels(1); g.endRep(); const m = g.m, won = !!g.st.won, W = g.o.street.pay(won, g); snd.fanfare(won); show('res'); $('hud').classList.add('hide'); const best = m.teams[won ? 0 : 1].all.slice().sort((a, b) => (b.kills || 0) - (a.kills || 0))[0]; podium(g, best); g.dir.hold = 0; g.dir.queue = []; g.dir.shot('win', { p: best, w: won }, true); m.hold = true; streetPage($('res'), g, won, W, () => { snd.go(); home.wipe(() => g.o.street.end({ won, sta: g.breath(), adv:W.adv })); });
  reviewButton($('res'),g.pointbook,()=>snd.tap());
}
// ---- the town ----
const wipe = f => new Promise(r => home.wipe(() => { f?.(); r(); })), shutG = () => { if (G_) { G_.dispose(); G_ = null; } };
const tale = () => tale.t || (tale.t = new Tale({ $, show, snd, save, encore, growth, bond, wipe, makeover: back=>creator.open(save.d.me,back), get world() { return world; }, load: async () => { titleOff(); shutG(); snd.empty = true; getWorld(); await preload(['gale'], p => bar.style.width = 10 + p * 85 + '%'); },
  // a street match from the first whistle to the page after it
  street: (id, st, pay) => new Promise(async r => { st.pay = pay; st.end = v => { shutG(); snd.empty = true; r(v); }; try { await startStreet(id, st); } catch (e) { console.error(e); st.end({ quit: 1 }); } }),
  league: (id, o) => new Promise(resolve => {
    const finish=v=>{shutG();snd.empty=true;resolve(v);};
    o.end=finish;
    const failed={quit:true,failed:true};
    if(busy){resolve(failed);return;}
    startMatch(id,o).catch(error=>{
      busy=false;
      console.warn('聯賽載入失敗',error);
      finish(failed);
    });
  }),
  drill: k => new Promise(r => startDrill(k, { end: () => { shutG(); snd.empty = true; r(); } })),
  film: async (id,o={}) => { if (!STORIES[id]) return; await scene(STORIES[id], { next: 1,...o }); const seen = save.d.seen = save.d.seen || {}; if (!seen[id]) { seen[id] = 1; growth.give(Object.fromEntries(STORIES[id].pair.map(k => [k, 30]))); } },
  album: back => { albumBack = back; album.show('gale'); }, locker: (back,k) => locker.show(back,k), six: back => openSix(back), pick: () => { openPick(); titleOn(); }, home: () => toTitle(), sound: () => $('uSnd').click() }));
const openTown = () => tale().enter();
async function toTitle() { show('title'); $('hud').classList.add('hide'); if (G_) { G_.dispose(); G_ = null; } await titleOn(); }

// ---------------- main loop ----------------
const TOP=pr, pace=new FramePace(), live=Q.get('fps')==='1';
let last=performance.now();
function reportPace() {
  const fps=pace.view==='play' && pace.fps;
  $('uPace').textContent=fps ? `近 ${(pace.elapsed/1000).toFixed(1)} 秒　${fps} FPS｜超過 25 ms　${pace.long} 格` : '幀率取樣中';
}
function adapt(ms,view) {
  if(document.hidden || G_?.stop || (view!=='title' && view!=='town' && view!=='play' && view!=='vs'))view=null;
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
  requestAnimationFrame(loop); if (DEV && window.__hold) return; const ms = now - last, dt = Math.min(.05, ms / 1000); last = now; if(encore.playing){const scene=encore.active.film.score||'toss';snd.update(dt,{scene,heat:scene==='rally'?.83:.18});return;} if (!G_ || paused || (screen !== 'play' && screen !== 'vs' && screen !== 'res' && screen !== 'huddle' && screen !== 'dres')) { snd.update(dt, { scene: G_ && !G_.demo && (paused || screen === 'how') ? 'toss' : screen === 'load' ? 'intro' : 'title' }); if (cine.ready && screen === 'comic') cine.frame(dt, W, H); else if (screen === 'town' && world?.on) { if(!world.mapOpen){adapt(ms, 'town');world.frame(dt);} } else if (V_ && (screen === 'card' || screen === 'studio')) V_.frame(dt, W, H); else if (world?.on && world.view && !G_ && ['title', 'how', 'make'].includes(screen)) { adapt(ms, 'title'); world.frame(dt); } else if(pace.view)pace.reset(null); return; }
  adapt(ms,screen); G_.tF = performance.now(); G_.frame(dt);
}
async function boot() {
  resize(); try { await Promise.all([document.fonts.load('40px Vb', '零秒扣殺'), document.fonts.load('40px Vn', '0123'), document.fonts.load('40px Vk', '一球入魂')]); } catch (e) {} BOOT.set(.38); await preload(['gale'], p => BOOT.set(.38 + p * .57)); snd.load(); if (save.d.me) { try { signOn(save.d.me); await preload(['gale']); } catch (e) { console.error(e); delete save.d.me; } } else dress(draft); await titleOn(); if (save.d.me) await mugOf(); show('title'); BOOT.done(); requestAnimationFrame(loop); if (DEV) { window.dev = { openTown, get tale() { return tale.t; }, World, get world() { return world; }, set world(w) { world = w; }, toStage, startStreet, Game, setG(g) { G_ = g; }, save_: save, encore, cine, scene, STORIES, EVENTS, growth, locker, home, evening, album, book, photos, startDrill, openPrac, league, lgp, startMatch, comic, squad, figure, get g() { return G_; }, get studio() { return editor; }, get title() { return world; }, creator, signOn, mugOf, stand, snd, input, touch, renderer, cam, shared, THREE, save, resize, show, step(dt) { G_.frame(dt); } }; }
}
boot().catch(e => { console.error(e); BOOT.fail('遊戲沒有載入完成，請按「再來一次」。', String(e?.message || e)); });
