// Out in the town: she walks where the thumb pulls, two of her friends come along, and everybody who can be spoken to or played against stands there to be seen.
// The same bodies as in a match, on the same legs; the lens looks down over her shoulder from the south and comes close when somebody speaks.
import * as THREE from './vendor/three.module.min.js';
import { PLAYERS, TEAMS, SP_COL } from './config.js';
import { Match, Player } from './sim.js';
import { Animator } from './anim.js';
import { Town, COURTS, areaOf } from './town.js';
import { TW } from './ground.js';
import { sign } from './signs.js';
import { shared } from './figure.js';
import { ACTIONS, WAITS } from './stories.js';
import { face as mug } from './faces.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, hyp = Math.hypot, D = Math.PI / 180, turnTo = (a, b) => { let d = (b - a) % 6.283185; if (d > Math.PI) d -= 6.283185; if (d < -Math.PI) d += 6.283185; return d; };
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const RUN = 5.3, WAKE = 30, FAR = 27, PM = new THREE.Matrix4(), FR = new THREE.Frustum(), SP = new THREE.Sphere();
const CHAT = ['ask', 'own', 'offer', 'two', 'close', 'short', 'nod', 'grin', 'call', 'promise', 'shy'];
export const ICON = { talk: '…', main: '！', foe: '戰', chase: '追', door: '▼', info: '？', gift: '★' };

export class World {
  // io: { $, snd, renderer, cam, size, figure, at, act(target), touch }
  constructor(io) {
    this.io = io; const { $ } = io; this.stick = { x: 0, y: 0, id: null }; this.cast = new Map(); this.icons = new Map(); this.t = 0; this.mode = 'walk'; const P = $('tPad');
    P.addEventListener('pointerdown', e => { io.snd.start(); if (this.mode === 'talk') { this.next?.(); return; } if (this.mode !== 'walk' || this.stick.id !== null) return; const [x, y] = io.at(e); Object.assign(this.stick, { id: e.pointerId, x0: x, y0: y, x: 0, y: 0, far: 0, t: performance.now() }); P.setPointerCapture?.(e.pointerId); });
    P.addEventListener('pointermove', e => { const s = this.stick; if (s.id !== e.pointerId) return; const [x, y] = io.at(e); let dx = x - s.x0, dy = y - s.y0; const l = hyp(dx, dy), R = 58; s.far = Math.max(s.far, l); if (l > R) { s.x0 += dx * (1 - R / l); s.y0 += dy * (1 - R / l); dx *= R / l; dy *= R / l; } if (s.far > 9) { s.x = dx / R; s.y = dy / R; } this.knob(); });
    const up = e => { const s = this.stick; if (s.id !== e.pointerId) return; const tap = s.far < 10 && performance.now() - s.t < 420; s.id = null; s.x = s.y = 0; this.knob(); if (tap) this.tap(...io.at(e)); }; for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) P.addEventListener(k, up);
    const K = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }; this.keys = {}; addEventListener('keydown', e => { if (!this.on) return; if (K[e.code]) this.keys[e.code] = K[e.code]; if (['Space', 'Enter'].includes(e.code)) { e.preventDefault(); if (this.mode === 'talk') this.next?.(); else if (this.near) io.act(this.near); } }); addEventListener('keyup', e => { delete this.keys[e.code]; }); addEventListener('blur', () => { this.keys = {}; });
    $('tAct').onclick = () => { io.snd.start(); if (this.near && this.mode === 'walk') io.act(this.near); };
  }
  knob() { const s = this.stick, K = this.io.$('tStick'); K.classList.toggle('on', s.id !== null && s.far > 9); if (s.id === null) return; K.style.transform = `translate(${s.x0.toFixed(1)}px,${s.y0.toFixed(1)}px)`; K.firstChild.style.transform = `translate(${(s.x * 40).toFixed(1)}px,${(s.y * 40).toFixed(1)}px)`; }
  // a finger on somebody in the picture: speak to her if she is near, else walk there
  tap(x, y) { const [W, H] = this.io.size(); let best = null, bd = 70; for (const g of this.cast.values()) { const q = this.where(g); if (!q) continue; const v = V(q.x, 1, q.z).project(this.io.cam); const d = hyp((v.x * .5 + .5) * W - x, (.5 - v.y * .5) * H - y); if (d < bd) { bd = d; best = g; } } if (best && best === this.near) return this.io.act(best); if (best && this.near && bd > 40) return this.io.act(this.near); if (!best && this.near && y > H * .4) { /* nothing */ } }

  // ---------- setting up ----------
  async enter(o) { // o: { trio: [keys], at: [x, z], yaw }
    if (!this.town) { this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#dff1f8'); this.town = new Town(this.scene); const m = this.m = new Match({ away: 'iron', human: null, seed: 11 }); m.players = []; m.state = 'point'; m.hold = true; m.stR = 0; m.pauseLen = 1e9; m.sched.length = 0; m.movePlayer = (p, dt) => this.step(p, dt); const B = m.ball; B.held = null; B.path = null; B.free = false; B.x = 0; B.y = -9; B.z = 0; this.body = new Map(); this.an = new Map(); }
    else if (this.town.g.parent !== this.scene) this.scene.add(this.town.g); this.on = true; this.mode = 'walk'; await this.trio(o.trio, o.at, o.yaw); this.cut = true; try { await this.io.renderer.compileAsync(this.scene, this.io.cam); } catch (e) {}
  }
  // who walks: the first one is steered
  async trio(keys, at, yaw = 0) {
    const old = this.us || [], pos = at ? { x: at[0], z: at[1] } : old[0] ? { x: old[0].p.x, z: old[0].p.z } : { x: 10, z: -2 }; const L = []; for (const k of keys) L.push(old.find(w => w.k === k) || await this.make(k, 'gale')); for (const w of old) if (!L.includes(w)) this.drop(w); this.us = L; L.forEach((w, i) => { w.lead = i === 0; const p = w.p; if (at || !old.includes(w)) { const q = { x: pos.x + (i ? (i === 1 ? -.8 : .8) : 0), z: pos.z + (i ? .9 : 0) }; this.town.clear(q); p.x = q.x; p.z = q.z; p.yaw = yaw; this.rest(w, yaw); } }); this.hero = L[0]; this.trail = []; for (let i = 0; i < 14; i++) this.trail.push([pos.x, pos.z + i * .25]); this.cut = !!at || this.cut;
  }
  async make(k, team) { const c = await this.io.figure(k, team), p = new Player(k, 0, 'OH'); p.on = true; p.s = 1; p.act = { k: 'talk', t0: this.m.t, v: .3 }; p.tight = .55; const w = { k, team, p, c, a: null }; this.anim(w); return w; }
  anim(w) { const { snd } = this.io; const a = w.a = new Animator(w.c, w.p); a.m = this.m; a.camP = this.io.cam.position; for (const h of w.c.chains) h.init = false; a.placeFeet(); a.onStep = (sp, pos) => { const d = this.hero ? hyp(pos.x - this.hero.p.x, pos.z - this.hero.p.z) : 9; if (d < 6 && sp > .6) snd.stepS(clamp((.10 + sp * .05) * (1 - d / 7), .02, .34), 0); }; this.m.players.push(w.p); this.an.set(w.p, a); this.scene.add(w.c.group); w.c.group.visible = true; w.c.fd = 1; w.c.fade?.(1, 9); }
  rest(w, face) { const p = w.p; p.vx = p.vz = 0; p.goal.x = p.x; p.goal.z = p.z; p.goal.spd = 0; if (face !== undefined) p.goal.face = p.yaw = face; w.a.placeFeet(); for (const h of w.c.chains) h.init = false; w.a.update(this.m.t, 1 / 60, 1 / 60, this.m, this.m.ball); w.c.upload(); /* so that the lens knows at once where her face is */ }
  drop(w, keep) { this.m.players = this.m.players.filter(p => p !== w.p); this.an.delete(w.p); w.c.group.removeFromParent(); if (!keep) w.c.free(); }
  // everybody who is out today: [{ id, kind, team, keys, at: [x, z], yaw, chase, icon, name }]
  people(L) { const ids = new Set(L.map(g => g.id)); for (const g of [...this.cast.values()]) if (!ids.has(g.id)) this.send(g); for (const q of L) { const g = this.cast.get(q.id); if (g && g.team === q.team && g.keys?.join() === q.keys?.join()) { const moved = q.at && (g.at[0] !== q.at[0] || g.at[1] !== q.at[1]); Object.assign(g, q); if (moved && g.L) this.place(g); } else { if (g) this.send(g); this.cast.set(q.id, { ...q, L: null, st: 'home' }); } } this.dirty = true; }
  send(g) { for (const w of g.L || []) this.drop(w); g.gone = true; this.cast.delete(g.id); this.icons.get(g.id)?.remove(); this.icons.delete(g.id); if (this.near === g) this.near = null; }
  async wake(g) { if (g.L || g.busy || !g.keys?.length) return; g.busy = true; const L = []; try { for (const k of g.keys) L.push(await this.make(k, g.team || 'gale')); } finally { g.busy = false; } if (g.gone || g.L || !this.on) { for (const w of L) this.drop(w); return; } g.L = L; this.place(g); }
  place(g) { const n = g.L.length, y = (g.yaw ?? 0) * D; g.L.forEach((w, i) => { const [x, z, f] = this.spot(g, i, g.at[0], g.at[1], y); w.p.x = x; w.p.z = z; const q = { x, z }; this.town.clear(q); w.p.x = q.x; w.p.z = q.z; this.rest(w, f); }); g.st = 'home'; void n; }
  // how a group of three stands: the captain in front, the other two beside and behind her, a little turned to each other
  spot(g, i, x, z, y) { if (g.row) { const o = (i === 0 ? 0 : i === 1 ? -1 : 1) * 1.35; return [x + Math.cos(y) * o, z - Math.sin(y) * o, y]; } if (!i) return [x, z, y]; const s = i === 1 ? -1 : 1, a = 1.0, b = .62; return [x + Math.cos(y) * s * a - Math.sin(y) * b, z - Math.sin(y) * s * a - Math.cos(y) * b, y - s * .30]; }
  where(g) { if (g.kind === 'door' || g.kind === 'item') return { x: g.at[0], z: g.at[1] }; const w = g.L?.[0]; return w ? w.p : null; }

  // ---------- how somebody moves ----------
  step(p, dt) {
    const g = p.goal; let tx, tz; if (p.dir) { tx = p.dir.x; tz = p.dir.z; } else { const dx = g.x - p.x, dz = g.z - p.z, d = hyp(dx, dz), sp = d < .04 ? 0 : Math.min(g.spd, Math.sqrt(2 * 8 * d) * .8, d * 9); tx = d > .002 ? dx / d * sp : 0; tz = d > .002 ? dz / d * sp : 0; }
    p.bvx = tx; p.bvz = tz; tx += p.fx || 0; tz += p.fz || 0; const ax = tx - p.vx, az = tz - p.vz, l = hyp(ax, az), mx = 17 * dt; if (l > mx) { p.vx += ax / l * mx; p.vz += az / l * mx; } else { p.vx = tx; p.vz = tz; } const x0 = p.x, z0 = p.z; p.x += p.vx * dt; p.z += p.vz * dt; if (this.town.clear(p, p.wide || .34) && dt > 0) { const vx = (p.x - x0) / dt, vz = (p.z - z0) / dt, v = hyp(vx, vz), m = hyp(p.vx, p.vz); if (v < m + .5) { p.vx = lerp(p.vx, vx, .6); p.vz = lerp(p.vz, vz, .6); } p.stuck = (p.stuck || 0) + dt; } else p.stuck = 0;
    const v = hyp(p.vx, p.vz), want = v > .45 ? Math.atan2(p.vx, p.vz) : typeof g.face === 'number' ? g.face : p.yaw; p.yaw += turnTo(p.yaw, want) * (1 - Math.exp(-dt * (v > .45 ? 11 : 6)));
  }
  drive(dt) {
    const h = this.hero.p, s = this.stick; let x = s.x, y = s.y; for (const k in this.keys) { x += this.keys[k][0]; y += this.keys[k][1]; } const l = hyp(x, y); if (this.mode !== 'walk' || l < .14) { h.dir = this.mode === 'walk' ? { x: 0, z: 0 } : null; if (this.mode === 'walk') { h.goal.x = h.x; h.goal.z = h.z; h.goal.face = h.yaw; } } else { const u = Math.min(1, l), sp = u < .55 ? lerp(1.3, 2.4, (u - .14) / .41) : lerp(3.6, RUN, (u - .55) / .45); h.dir = { x: x / l * sp, z: y / l * sp }; h.goal.x = h.x + h.dir.x * .5; h.goal.z = h.z + h.dir.z * .5; h.goal.spd = sp; }
    const T = this.trail, q = T[0]; if (hyp(h.x - q[0], h.z - q[1]) > .22) { T.unshift([h.x, h.z]); if (T.length > 60) T.length = 60; }
    this.us.forEach((w, i) => { if (!i) return; const p = w.p; if (this.mode !== 'walk') return; let left = .55 + i * .95, k = 0; while (k < T.length - 1 && left > 0) { const a = k ? T[k - 1] : [h.x, h.z]; left -= hyp(T[k][0] - a[0], T[k][1] - a[1]); k++; } const G = T[Math.min(k, T.length - 1)], a = T[Math.max(0, k - 2)], dx = a[0] - G[0], dz = a[1] - G[1], l_ = hyp(dx, dz) || 1, side = (i === 1 ? -1 : 1) * .42, d = hyp(p.x - G[0], p.z - G[1]), run = hyp(h.vx, h.vz); p.goal.x = G[0] - dz / l_ * side; p.goal.z = G[1] + dx / l_ * side; p.goal.spd = run < .3 && d < .9 ? 0 : clamp(run * .9 + (d - .5) * 2.4, 1.2, RUN * 1.18); if (run < .3 && d < .9) { p.goal.x = p.x; p.goal.z = p.z; const f = Math.atan2(h.x - p.x, h.z - p.z); if (Math.abs(turnTo(p.goal.face ?? f, f)) > .9) p.goal.face = f + (i === 1 ? .35 : -.35); } if (d > 9 || p.stuck > 1.4 && d > 2.2) { p.x = G[0]; p.z = G[1]; this.rest(w); p.stuck = 0; } });
  }
  // people who stand and wait, and the few who come after you
  others(dt) {
    const h = this.hero.p; this.close = null; let bd = 9; for (const g of this.cast.values()) {
      const q = this.where(g), hx = g.at[0] - h.x, hz = g.at[1] - h.z, far = hyp(hx, hz); if (!q) { if (far < WAKE && this.mode === 'walk') this.wake(g); continue; } if (g.L && far > WAKE + 16 && this.m.players.length > 22) { for (const w of g.L) this.drop(w); g.L = null; continue; } const d = g.L ? Math.min(...g.L.map(w => hyp(w.p.x - h.x, w.p.z - h.z))) : hyp(q.x - h.x, q.z - h.z); g.d = d;
      if (this.mode === 'walk' && !g.shut) { const reach = g.kind === 'door' ? g.r || 2.0 : g.kind === 'item' ? 1.3 : g.row ? 2.6 : 2.0; if (d < reach && d < bd) { bd = d; this.close = g; } }
      if (!g.L) continue; const lead = g.L[0].p;
      if (g.kind === 'foe' && this.mode === 'walk' && !g.shut) {
        const home = hyp(lead.x - g.at[0], lead.z - g.at[1]); if (g.chase && this.calm <= 0) { if (g.st === 'home' && d < 8.5 && home < 3) { g.st = 'see'; g.t = .62; this.io.saw?.(g); } else if (g.st === 'see') { if ((g.t -= dt) <= 0) g.st = 'run'; } else if (g.st === 'run' && (home > 15 || d > 13)) g.st = 'back'; else if (g.st === 'back' && home < .6) g.st = 'home'; else if (g.st === 'back' && d < 5 && home < 9) g.st = 'run'; } else if (g.st === 'run' || g.st === 'see') g.st = 'back';
        if (d < (g.st === 'run' ? 1.05 : .95) && this.calm <= 0) { this.io.act(g, true); return; }
      }
      const run = g.st === 'run', back = g.st === 'back'; g.L.forEach((w, i) => { const p = w.p; if (run) { const [x, z] = i ? this.spot(g, i, lead.x, lead.z, lead.yaw) : [h.x + h.vx * .25, h.z + h.vz * .25]; p.goal.x = x; p.goal.z = z; p.goal.spd = i ? 5.2 : 4.35; } else if (back) { const [x, z, f] = this.spot(g, i, g.at[0], g.at[1], (g.yaw ?? 0) * D); p.goal.x = x; p.goal.z = z; p.goal.face = f; p.goal.spd = 2.6; } else if (this.mode === 'walk') { const [x, z, f] = this.spot(g, i, g.at[0], g.at[1], (g.yaw ?? 0) * D); if (hyp(p.x - x, p.z - z) > .5) { p.goal.x = x; p.goal.z = z; p.goal.spd = 1.5; } const look = d < (g.st === 'see' ? 12 : 4.2); p.goal.face = look ? Math.atan2(h.x - p.x, h.z - p.z) : f; } });
      // a small life of their own while nobody is near
      if (this.mode === 'walk' && d < FAR) for (const w of g.L) { if (!run && (w.next === undefined || this.m.t > w.next)) { w.next = this.m.t + 3.5 + Math.random() * 6; const A = ACTIONS[CHAT[Math.random() * CHAT.length | 0]], o = g.L.find(q => q !== w); this.gesture(w, A, 2.2, ['calm', 'smile', 'grin', 'think', 'warm'][Math.random() * 5 | 0], .1, o); } else if (run && w.a.card) w.a.card = null; }
    }
  }
  // arms and head for something she says: three poses, like in the films
  gesture(w, seq, dur, f, d0 = .1, at) { const K = [`0 @${f}`], pose = (time, data, dt) => { const [arm, other, ...body] = data.split(' '), rest = ['n0', 't0', 'w0', 'p1'].filter(v => !body.some(q => q[0] === v[0])); K.push(`${time} - - ${[...rest, ...body].join(' ')} /${dt}`, `${time + .065} ${arm} - /${dt}`, `${time + .14} - ${other} /${dt}`); }; pose(0, seq[0], .34); pose(d0 + .1, seq[1], .42); pose(d0 + dur, seq[2], .5); w.a.card = { nm: 'film', J: sign(K.join(' | ') + ' =99'), t0: this.m.t, T: dur + d0 + 1.6, at: at ? at.c : null }; }

  // ---------- speaking ----------
  // lines: [who, words, gesture, her face, the other one's face]; who: a key, or 'me' for the one who is steered
  async say(lines, g, o = {}) {
    const { $, snd } = this.io, B = $('tBox'); if (this.mode !== 'talk') this.gather = this.t; this.mode = 'talk'; this.stick.id = null; this.stick.x = this.stick.y = 0; this.knob(); const all = [...this.us, ...(g?.L || [])], find = k => k === 'me' ? this.hero : all.find(w => w.k === k); this.meet(g); for (const w of this.us) if (hyp(w.p.x - w.p.goal.x, w.p.z - w.p.goal.z) > 5) { w.p.x = w.p.goal.x; w.p.z = w.p.goal.z; this.rest(w, w.p.goal.face); } this.ui(); let n = 0;
    for (const [k, t, move = 'ask', f = 'calm', lf = 'calm'] of lines) { const w = find(k), P = PLAYERS[w?.k || k]; this.sp = w || this.sp; this.li = w && g?.L?.includes(w) ? this.hero : g?.L?.[0] || this.us[1]; if (this.li === this.sp) this.li = this.us.find(q => q !== this.sp) || this.sp; this.shotN = (this.shotN || 0) + (n ? 1 : 0); B.classList.remove('hide', 'ask'); const nm = el('b', '', P?.name || k), tx = el('p', '', t), who = el('small', '', w && g?.L?.includes(w) ? TEAMS[w.team]?.short || '' : ''); { const c = new THREE.Color(SP_COL[w?.k] || (g?.L?.includes(w) && TEAMS[w.team]?.col.main) || '#1b2a5c'); while (c.r * .3 + c.g * .59 + c.b * .11 > .56) c.multiplyScalar(.9); nm.style.setProperty('--c', c.getStyle()); } if (who.textContent) nm.append(who); B.replaceChildren(nm, tx, el('i', 'tN')); B.classList.remove('in'); void B.offsetWidth; B.classList.add('in'); snd.card(.35);
      const dur = Math.max(1.6, .9 + .10 * t.length); if (w) { this.gesture(w, ACTIONS[move] || ACTIONS.ask, dur, f, .1, this.li); w.a.mi.talk(Array.from(t, (c, i) => /[，。！？、…「」\s]/.test(c) ? ['_', 0] : ['aienou'[(i * 5 + c.charCodeAt(0)) % 6], .40 + .16 * (i % 3)]), .105); } if (this.li && this.li !== w) { const L = this.li; this.gesture(L, [WAITS[n % 4], WAITS[(n + 1) % 4] + ' n5 p3', WAITS[(n + 1) % 4] + ' n-1 p1'], dur, lf, .7, w); L.a.mi.hush(); }
      n++; const t0 = performance.now(); await new Promise(r => { this.next = () => { if (performance.now() - t0 < 260) return; this.next = null; r(); }; if (o.auto) setTimeout(() => this.next?.(), dur * 1000 + 900); }); snd.tap(); }
    if (!o.stay) this.hush();
  }
  // a question with two or three answers
  async ask(q, L, g) { const { $, snd } = this.io, B = $('tBox'); if (this.mode !== 'talk') { this.mode = 'talk'; this.meet(g); this.ui(); } B.classList.remove('hide'); B.classList.add('ask'); this.next = null; return new Promise(r => { B.replaceChildren(el('p', 'tQ', q), ...L.map((a, i) => { const b = el('button', 'fQ'); b.append(el('b', '', a.t), ...(a.w ? [el('small', '', a.w)] : [])); b.onclick = () => { snd.go(); B.classList.remove('ask'); r(i); }; return b; })); B.classList.remove('in'); void B.offsetWidth; B.classList.add('in'); snd.card(.6); }); }
  hush() { this.io.$('tBox').classList.add('hide'); this.mode = 'walk'; this.calm = 1.2; this.sp = this.li = null; this.next = null; for (const w of [...this.us]) w.a.card = null; this.ui(); }
  // both sides find a place to stand, face to face
  meet(g) {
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
    if (this.mode === 'talk' && this.sp && !off) {
      const s = this.sp.c.wp[5], l = (this.li || this.hero).c.wp[5], n = (this.shotN || 0) % 3, mid = V().addVectors(s, l).multiplyScalar(.5), ax = V(s.x - l.x, 0, s.z - l.z); const far = Math.min(1.45, Math.max(.9, ax.length())); if (ax.lengthSq() < .05) ax.copy(this.axis); ax.normalize(); let sd = V(-ax.z, 0, ax.x); if (sd.z < 0) sd.multiplyScalar(-1);
      if (n === 0) { P.copy(s).addScaledVector(ax, -far - 1.30).addScaledVector(sd, .98); P.y = l.y + .16; L.copy(s).addScaledVector(ax, -.12).addScaledVector(sd, .10); L.y -= tall ? .27 : .14; f = tall ? 36 : 32; } else if (n === 1) { P.copy(s).addScaledVector(ax, -1.62).addScaledVector(sd, .62); P.y = s.y + .02; L.copy(s); L.y -= tall ? .20 : .07; f = tall ? 40 : 29; } else { P.copy(s).addScaledVector(ax, -1.10).addScaledVector(sd, 1.12); P.y = s.y - .26; L.copy(s); L.y -= tall ? .13 : .05; f = tall ? 38 : 28; roll = .035; }
      k = 7; TW.uHero.value.copy(L); TW.uCutR.value.set(1.6, 2.4); if (this.lastSp !== this.sp || this.lastN !== n) { this.lastSp = this.sp; this.lastN = n; this.cut = n !== 0 || this.cut; }
    } else { const v = V(h.vx, 0, h.vz).multiplyScalar(.34), A = this.aim = this.aim || V(h.x, 0, h.z); A.lerp(V(h.x + v.x, 0, h.z + v.z), this.cut ? 1 : 1 - Math.exp(-dt * 4.2)); const zoom = this.mode === 'foe' ? .72 : 1; P.set(A.x, (tall ? 13.2 : 9.0) * zoom, A.z + (tall ? 11.8 : 10.0) * zoom); L.set(A.x, .7, A.z - (tall ? 1.5 : 1.1) * zoom); f = tall ? 50 : 38; TW.uHero.value.set(h.x, 1.0, h.z); TW.uCutR.value.set(1.9, 3.3); this.lastSp = null; }
    if (this.cut) { cam.position.copy(P); this.l_ = L.clone(); this.f_ = f; this.r_ = roll; if (this.aim) this.aim.set(h.x, 0, h.z); this.cut = false; } else { const u = 1 - Math.exp(-dt * k); cam.position.lerp(P, u); this.l_.lerp(L, u); this.f_ += (f - this.f_) * u; this.r_ += (roll - this.r_) * u; } cam.clearViewOffset(); cam.up.set(Math.sin(this.r_), Math.cos(this.r_), 0); cam.fov = this.f_; cam.aspect = W / H; cam.near = .1; cam.far = 260; cam.lookAt(this.l_); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); TW.uCut.value = this.mode === 'talk' ? 1.12 : 1; /* in the talks nothing at all may stay in front of a face */
  }

  // ---------- once per frame ----------
  frame(dt) {
    if (!this.on || !this.hero) return; const m = this.m, { renderer: r, cam, $ } = this.io, [W, H] = this.io.size(); this.t += dt; shared.uTime.value = this.t; this.calm = Math.max(0, (this.calm || 0) - dt); this.drive(dt); this.others(dt); if (!this.on) return;
    m.update(dt); m.ev.length = 0; const h = this.hero.p; this.lens(dt); PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); FR.setFromProjectionMatrix(PM); const px = 1.75 / (2 * Math.tan(cam.fov * .008727)) * H * r.getPixelRatio(), L = [...this.us, ...[...this.cast.values()].flatMap(g => g.L || [])];
    for (const w of L) { const p = w.p, c = w.c, d = hyp(p.x - h.x, p.z - h.z); SP.center.set(p.x, 1, p.z); SP.radius = 1.4; const seen = this.mode === 'talk' && (w === this.sp || w === this.li) || d < FAR + 8 && FR.intersectsSphere(SP); c.group.visible = seen; if (!seen && !w.lead) { w.off = true; continue; } if (w.off) { w.off = false; w.a.placeFeet(); for (const q of c.chains) q.init = false; } const dc = cam.position.distanceTo(c.wp[5]); w.a.near = dc < 4 ? .8 : .3; w.a.update(m.t, dt, dt, m, m.ball); w.a.wristCap?.(16, 16); c.upload(); c.view(px / Math.max(.4, dc), seen); c.fade(this.mode === 'talk' && dc < .5 ? 0 : 1, dt); }
    r.info.reset(); r.setRenderTarget(null); r.autoClear = true; r.render(this.scene, cam); this.labels(W, H);
    const A = areaOf(h.x, h.z); if (A && A.id !== this.area && this.mode === 'walk') { this.area = A.id; const e = $('tPlace'); e.textContent = A.n; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); this.io.enter?.(A.id); }
    if (this.close !== this.near) { this.near = this.close; this.ui(); }
  }
  // the marks above their heads, and the arrow to where the story goes on
  labels(W, H) {
    const box = this.io.$('tIcons'), cam = this.io.cam, talk = this.mode !== 'walk'; box.classList.toggle('off', talk); if (talk) return; const v = V();
    for (const g of this.cast.values()) { let e = this.icons.get(g.id); const want = g.icon && (g.L || g.kind === 'door' || g.kind === 'item') && g.d < 22; if (!want) { if (e) e.style.display = 'none'; continue; } if (!e) { e = el('div', 'tI'); this.icons.set(g.id, e); box.append(e); } const ic = g.st === 'run' || g.st === 'see' ? 'saw' : g.icon; if (e.dataset.i !== ic || e.dataset.n !== (g.name || '')) { e.dataset.i = ic; e.dataset.n = g.name || ''; e.className = 'tI ' + ic; e.replaceChildren(el('b', '', ic === 'saw' ? '！' : ICON[ic]), ...(g.name ? [el('small', '', g.name)] : [])); } const q = this.where(g); v.set(q.x, g.kind === 'door' ? g.y ?? 2.9 : g.kind === 'item' ? 1.1 : 2.16, q.z).project(cam); e.style.display = v.z > 1 ? 'none' : ''; e.style.transform = `translate(${((v.x * .5 + .5) * W).toFixed(1)}px,${((.5 - v.y * .5) * H).toFixed(1)}px)`; e.classList.toggle('near', this.near === g); }
    const a = this.io.$('tWay'), G = this.goal; if (!G) { a.classList.add('hide'); return; } v.set(G[0], 1, G[1]).project(cam); const sx = v.x * .5 + .5, sy = .5 - v.y * .5, h = this.hero.p, d = hyp(G[0] - h.x, G[1] - h.z), out = v.z > 1 || sx < .06 || sx > .94 || sy < .14 || sy > .86; a.classList.toggle('hide', !out); if (out) { const w = Math.atan2(G[1] - h.z, G[0] - h.x), cx = W / 2, cy = H * .5, R = Math.min(W * .42 / Math.max(.02, Math.abs(Math.cos(w))), H * .30 / Math.max(.02, Math.abs(Math.sin(w)))); a.style.transform = `translate(${(cx + Math.cos(w) * R).toFixed(1)}px,${(cy + Math.sin(w) * R).toFixed(1)}px)`; a.firstChild.style.transform = `rotate(${w}rad)`; a.lastChild.textContent = Math.round(d) + ' 公尺'; }
  }
  ui() { const { $ } = this.io, g = this.near, b = $('tAct'), W = this.mode === 'walk'; $('town').dataset.mode = this.mode; b.classList.toggle('hide', !W || !g); if (g && W) { const t = g.verb || { foe: '挑戰', talk: '說話', door: '進去', item: '看看' }[g.kind]; b.replaceChildren(el('b', '', t), ...(g.name ? [el('small', '', g.name)] : [])); b.className = 'tA ' + g.kind; } }

  // ---------- into a match and back ----------
  // hands over everybody who is going to play; the town goes with them
  lend(L) { const M = new Map(); for (const w of L) { this.drop(w, true); w.c.group.visible = true; M.set(w.k, w.c); } this.on = false; return M; }
  back(L) { this.scene.add(this.town.g); for (const w of L) { w.p.act = { k: 'talk', t0: this.m.t, v: .3 }; w.p.down = -9; w.p.air = null; w.p.y = 0; this.anim(w); this.rest(w, w.p.goal.face ?? w.p.yaw); } this.on = true; this.cut = true; }
  leave() { this.on = false; for (const g of [...this.cast.values()]) { for (const w of g.L || []) this.drop(w); g.L = null; } for (const e of this.icons.values()) e.remove(); this.icons.clear(); this.cast.clear(); for (const w of this.us || []) this.drop(w); this.us = null; this.hero = null; this.near = null; }
}
export { COURTS, mug };
