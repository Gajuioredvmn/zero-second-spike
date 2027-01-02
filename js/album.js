// The scrapbook: a page of stickers for every team, a page for every player (she stands there in person and shows the gestures you have seen), photographs taken during the matches, the comics, the cups.
import * as THREE from './vendor/three.module.min.js';
import { TEAMS, PLAYERS, SP_COL, RIVALS } from './config.js';
import { PROFILE } from './biography.js';
import { dance, count as takes, faultNames, styleFor } from './mistakes.js';
import { face } from './faces.js';
import { MINE, cardOf } from './own.js';
import { Animator } from './anim.js';
import { strike } from './snap.js';
import { STORIES } from './stories.js';
import { moodOf } from './squad.js';
import { CUP, INK as PAGE } from './league.js';
import { HEART } from './bond.js';
import { DRILLS, medalOf } from './drill.js';

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const LV = { easy: '輕鬆', normal: '普通', hard: '地獄' }, STAT = [['pow', '扣球'], ['jump', '彈跳'], ['spd', '速度'], ['rec', '接球'], ['blk', '攔網'], ['srv', '發球']];
export const crew = id => [...TEAMS[id].six, TEAMS[id].libero, ...(TEAMS[id].bench || [])], teamOf = k => Object.keys(TEAMS).find(t => crew(t).includes(k)), signs = k => (MINE[k] || []).filter(c => c.includes(':'));

// ---------------- what has been collected ----------------
export class Book {
  constructor(save) { this.save = save; const d = save.d; d.got = d.got || {}; d.heard = d.heard || {}; d.stk = d.stk || {}; for (const r of RIVALS) if (!d.stk[r]) d.stk[r] = []; if (d.won) for (const r of RIVALS) if (d.won[r] && !d.stk[r].length) this.earn(r, true); }
  has(k) { const t = teamOf(k); return t === 'gale' || !!this.save.d.stk[t]?.includes(k); }
  // a gesture somebody has shown after her own point, a line that has been heard
  saw(k, id) { if (!id.includes(':') || id.includes('~')) return; const L = this.save.d.got[k] = this.save.d.got[k] || []; if (!L.includes(id)) { L.push(id); this.dirty = 1; } }
  hear(n) { if (!this.save.d.heard[n]) { this.save.d.heard[n] = 1; this.dirty = 1; } }
  // stickers of the team that has just been played: three for a victory, one for trying; the stars come last
  earn(id, win) { const L = this.save.d.stk[id], left = crew(id).filter(k => !L.includes(k)).map(k => [Math.random() + (PLAYERS[k].star ? .55 : 0), k]).sort((a, b) => a[0] - b[0]).map(q => q[1]).slice(0, win ? 3 : 1); L.push(...left); this.save.put(); return left; }
  put() { if (this.dirty) { this.dirty = 0; this.save.put(); } }
  count() { let a = 0, b = 0; for (const t of ['gale', ...RIVALS]) for (const k of crew(t)) { b++; if (this.has(k)) a++; } return [a, b]; }
}

// ---------------- photographs: small pictures, the newest first, as many as the browser lets us keep ----------------
const KEY = 'zerospike.ph', MAX = 24;
export const photos = { list: null, all() { if (!this.list) { try { this.list = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { this.list = []; } } return this.list; }, add(p) { const L = this.all(); L.unshift(p); L.length = Math.min(L.length, MAX); for (;;) { try { localStorage.setItem(KEY, JSON.stringify(L)); return true; } catch (e) { if (L.length < 2) return false; L.pop(); } } }, drop(i) { const L = this.all(); L.splice(i, 1); try { localStorage.setItem(KEY, JSON.stringify(L)); } catch (e) {} } };

// ---------------- she stands in front of you ----------------
export class Booth {
  constructor(R, cam, get, size) { this.size = size; this.R = R; this.cam = cam; this.get = get; this.S = new THREE.Scene(); this.t = 0; this.yaw = 0; this.vy = 0; this.on = false; const f = this.floor = new THREE.Mesh(new THREE.CircleGeometry(1.05, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55 })); f.rotation.x = -Math.PI / 2; f.position.y = .002; const r = new THREE.Mesh(new THREE.RingGeometry(1.10, 1.16, 64), new THREE.MeshBasicMaterial({ color: 0xffffff })); r.rotation.x = -Math.PI / 2; r.position.y = .002; this.S.add(f, r); }
  async set(key, team, col) {
    const n = this.n = (this.n || 0) + 1, c = await this.get(key, team); if (n !== this.n || !this.on) { c.free(); return; } if (this.c) { this.S.remove(this.c.group); this.c.free(); } this.c = c; this.wall(col, PLAYERS[key].no); this.S.add(c.group); const d = PLAYERS[key], p = this.p = { key, d, x: 0, z: 0, y: 0, vx: 0, vz: 0, yaw: 0, s: 1, team: 0, on: true, air: null, down: -9, landT: -9, goal: { x: 0, z: 0, spd: 3, face: 0 }, act: { k: 'idle', t0: 0 }, lx: () => 0 }; this.a = new Animator(c, p); this.a.placeFeet(); this.t = this.till = 0; this.yaw = .28; this.vy = 0; this.a.near = 1; this.z = 0; this.c.group.visible = true;
  }
  wall(col, no) {
    const [w, h] = this.size(), tall = w < h, k = document.createElement('canvas'); k.width = Math.round(w * .75); k.height = Math.round(h * .75); const g = k.getContext('2d'); g.scale(.75, .75); g.fillStyle = col; g.fillRect(0, 0, w, h); const x = tall ? w / 2 : w * .24, y = tall ? h * .27 : h * .56, R = Math.hypot(w, h); g.fillStyle = 'rgba(255,255,255,.17)'; for (let i = 0; i < 18; i++) { const a = (i + .25) / 18 * Math.PI * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); g.lineTo(x + Math.cos(a + .175) * R, y + Math.sin(a + .175) * R); g.fill(); }
    const f = tall ? Math.min(w * 1.02, h * .50) : h * .98; g.font = `400 ${f}px Vn,Impact,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,.42)'; g.fillText(String(no), x, (tall ? h * .245 : h * .50)); const t = this.S.background; if (t?.isTexture) t.dispose(); const T = this.S.background = new THREE.CanvasTexture(k); T.colorSpace = THREE.NoColorSpace;
  }
  prepare() {
    this.till = 0;
    this.c.signs = false;
    this.a.card = null;
    this.p.act = { k:'pose', on:true, still:true, t0:this.t };
  }
  play(id, wait = .05) { const J = cardOf(id); if (!J || !this.p) return 0; this.p.act = { k: 'joy', t0: this.t, star: true, v: .5 }; this.a.card = { nm: id + this.t, J, t0: this.t + wait, T: J.T, at: 'cam' }; this.c.signs = !!J.sign; this.till = this.t + wait + J.T; return J.T; }
  mistake(id,reason) {
    if(!this.p || this.orbit)return;
    const J=dance(this.p.key,id,reason,this.p.d.voice);
    this.p.act={k:'sad',err:true,t0:this.t};
    this.a.card={nm:'sad:'+this.p.key+':'+id,J,t0:this.t,T:J.T,at:null};
    this.c.signs=true;
    this.till=this.t+J.T;
    return J.mistake;
  }
  // The pose stays in world space. Only the camera and the eyelids move.
  startOrbit(arena) {
    if (!this.c || !arena) return;
    if (!this.orbit) {
      const key = this.p.key;
      const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .08, 90);
      scene.background = new THREE.Color('#dff1f8');
      cam.userData.aperture = 1.15;
      const z = 5, shadow = this.c.shadow.visible;
      const { mi } = strike(this.c, key, { entry:true, t:.91, z, cam: { x: .32, y: 1.5, z: z + 2.5 } });
      mi.look = null;
      mi.jx = mi.jy = 0;
      mi.set(mi.name, Infinity, 99);
      this.orbit = { arena, scene, cam, mi, shadow, z, x: this.c.wp[3].x * .5 };
    }
    const o = this.orbit;
    o.t = 0;
    o.yaw = .13;
    o.manual = false;
    o.mi.bl = -1;
    o.mi.next = .65;
    o.mi.dbl = false;
    o.mi.jt = 9;
  }
  stopOrbit() {
    if (!this.orbit) return;
    this.c.shadow.visible = this.orbit.shadow;
    this.orbit = null;
    this.held = false;
  }
  orbitFrame(dt, W, H) {
    const o = this.orbit, { arena, cam, scene, x, z } = o;
    o.t += dt;
    if (!o.manual) {
      const u = clamp((o.t - 1.35) / 6.7, 0, 1);
      o.yaw = .13 + u * u * (3 - 2 * u) * Math.PI * 2;
    }
    o.mi.update(dt, 1);
    // A single blink before the move. Leave the natural cadence alone
    // once she turns away, including when the user parks the camera.
    if (o.t < 1.35 && o.mi.bl >= 0) o.mi.dbl = false;
    const a = o.yaw, turn = .5 - .5 * Math.cos(a - .13);
    cam.aspect = W / H;
    const span = Math.max(1, .84 / Math.max(.46, cam.aspect));
    const d = (span + .28 * turn) * this.c.scale / (2 * Math.tan(cam.fov * Math.PI / 360));
    const y = (1.38 - .10 * turn - .16 * (span - 1)) * this.c.scale;
    cam.position.set(x + d * Math.sin(a), y + .055 + .15 * turn, z + d * Math.cos(a));
    cam.lookAt(x, y, z);
    cam.userData.focusDistance = d;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    this.R.info.reset();
    this.R.setRenderTarget(null);
    // Borrow only the court, not the title actors or overlays.
    const parent = arena.g.parent;
    scene.add(arena.g, this.c.group);
    try {
      arena.render(this.R, scene, cam);
    } finally {
      parent.add(arena.g);
      this.S.add(this.c.group);
    }
  }
  frame(dt, W, H) {
    if (this.orbit) return this.orbitFrame(dt, W, H);
    if (!this.c) { this.R.setRenderTarget(null); this.R.setClearColor(0xdff3f9, 1); this.R.clear(); this.R.setClearColor(0, 1); return; } this.t += dt;
    if (this.p.act.k === 'pose' && this.t - this.p.act.t0 > 2.25) {
      this.p.act = { k: 'idle', t0: this.t };
    }
    if (!this.held) { this.vy *= Math.exp(-dt * 2.6); this.yaw += this.vy * dt; const g = Math.round((this.yaw - .28) / (Math.PI * 2)) * Math.PI * 2 + .28; if (Math.abs(this.vy) < .25) this.yaw += (g - this.yaw) * (1 - Math.exp(-dt * .9)); } if (this.till && this.t > this.till) { this.till = 0; this.p.act = { k: 'idle', t0: this.t }; this.a.card = null; }
    const tall = W < H, s = this.c.scale, cam = this.cam, m = { state: 'preServe', lastWin: 0, serving: 0, stats: { rallies: [1] }, over: false, hit: null }; if (this.till) { m.state = 'point'; if(this.p.act.k==='sad')m.lastWin=1; } /* all of her while she waits, closer when she shows something: hands and face */ this.z = (this.z || 0) + ((this.till ? 1 : 0) - (this.z || 0)) * (1 - Math.exp(-dt * 3.2)); const z = this.z, a = this.yaw, f = tall ? 34 : 24, tot = tall ? lerp(4.45, 3.15, z) : lerp(2.02, 1.52, z), D = tot / 2 / Math.tan(f * Math.PI / 360), ly = lerp(.93, 1.42, z) * s; cam.clearViewOffset(); if (tall) cam.setViewOffset(W, H, 0, H * .255, W, H); else cam.setViewOffset(W, H, W * .26, 0, W, H); cam.fov = f; cam.up.set(0, 1, 0); cam.position.set(Math.sin(a) * D, ly + .30, Math.cos(a) * D); cam.lookAt(0, ly, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.a.camP = cam.position; this.c.view(1500, true); this.a.update(this.t, dt, dt, m, { x: cam.position.x, y: cam.position.y, z: cam.position.z }); this.R.info.reset(); this.R.setRenderTarget(null); this.R.render(this.S, cam);
  }
  close() { this.stopOrbit(); this.on = false; this.n = (this.n || 0) + 1; if (this.c) { this.S.remove(this.c.group); this.c.free(); this.c = null; } this.cam.clearViewOffset(); }
}

// ---------------- the pages ----------------
export class Album {
  constructor(io) {
    this.io = io;
    this.tab = 'gale';
    const { $, snd } = io, S = $('kSpin');
    $('aBack').onclick = () => { snd.tap(); io.home(); };
    $('kBack').onclick = () => {
      snd.tap();
      if (this.booth.orbit) {
        this.booth.stopOrbit();
        this.orbitUI(false);
        this.booth.prepare();
      } else {
        this.leave();
        this.show();
      }
    };
    $('kOrbit').onclick = () => {
      snd.tap();
      this.clipButton?.classList.remove('on');
      this.clipButton = null;
      snd.calls.stopPreview();
      this.booth.a.mi.hush();
      this.booth.startOrbit(io.arena());
      this.orbitUI(!!this.booth.orbit);
    };
    let x0 = null;
    S.onpointerdown = e => {
      x0 = io.at(e)[0];
      this.booth.held = true;
      try { S.setPointerCapture(e.pointerId); } catch (q) {}
      this.mv = 0;
    };
    S.onpointermove = e => {
      if (x0 === null) return;
      const x = io.at(e)[0], d = (x - x0) * .0105;
      x0 = x;
      this.mv += Math.abs(d);
      const o = this.booth.orbit;
      if (o) {
        if (this.mv < .015) return;
        o.manual = true;
        o.yaw -= d;
      } else {
        this.booth.yaw -= d;
        this.booth.vy = -d * 40;
      }
    };
    S.onpointerup = S.onpointercancel = () => {
      if (x0 === null) return;
      x0 = null;
      this.booth.held = false;
      if (this.mv < .05 && !this.booth.orbit) this.again();
    };
  }
  orbitUI(active) {
    const { $ } = this.io;
    $('card').classList.toggle('orbit', active);
    $('kOrbit').textContent = active ? '再看一次' : '環繞 360°';
  }
  get book() { return this.io.book; }
  show(tab) {
    const { $, show, snd } = this.io; if (tab) this.tab = tab; show('album'); const [a, b] = this.book.count(); $('aN').textContent = `貼紙 ${a}／${b}`; const T = [...['gale',...RIVALS].map(id=>[id,TEAMS[id].short]), ['photo', '照片'], ['comic', '漫畫'], ['cup', '獎盃']]; $('aTab').replaceChildren(...T.map(([k, n]) => { const e = el('button', k === this.tab ? 'on' : '', n); e.style.setProperty('--c', PAGE[k] || { photo: '#8fd8e2', comic: '#ffb79a', cup: '#ffe08a' }[k]); e.onclick = () => { snd.whoosh(.35); this.show(k); }; return e; })); const P = $('aPage'); P.style.setProperty('--c', PAGE[this.tab] || { photo: '#8fd8e2', comic: '#ffb79a', cup: '#ffe08a' }[this.tab]); P.scrollTop = 0; P.className = 'pg ' + this.tab; P.replaceChildren(); this[TEAMS[this.tab] ? 'team' : this.tab](P);
  }
  team(P) {
    const id = this.tab, T = TEAMS[id], L = crew(id), h = el('div', 'tt'); h.append(el('b', '', T.name), el('span', '', T.tag || '海風吹到哪裡，球就打到哪裡')); const g = el('div', 'grid'); L.forEach((k, i) => { const p = PLAYERS[k], ok = this.book.has(k), b = el('button', 'stk' + (ok ? '' : ' no') + (p.star ? ' star' : '')), q = el('span', 'pi'); b.style.setProperty('--r', ((i * 47) % 9 - 4) * .7 + 'deg'); q.append(face(k)); b.append(q, el('b', '', ok ? p.name : '？'), el('em', '', p.no)); if (ok) { const n = signs(k).length, m = (this.io.save.d.got[k] || []).length, s = el('i', 'pr'); s.style.setProperty('--p', Math.round(m / n * 100) + '%'); b.append(s); b.onclick = () => { this.io.snd.card(.8); this.open(k); }; } g.append(b); }); P.append(h, g); if (id !== 'gale' && L.some(k => !this.book.has(k))) P.append(el('p', 'hint', '跟她們比賽就會拿到貼紙，贏了拿三張。'));
  }
  photo(P) {
    const L = photos.all(); if (!L.length) { P.append(el('p', 'empty', '還沒有照片。\n比賽裡的精彩時刻會自動拍下來，\n打完一場就會貼在這裡。')); return; } const g = el('div', 'pols'); L.forEach((p, i) => { const b = el('button', 'pol'), m = new Image(); m.src = p.u; m.alt = p.c; b.style.setProperty('--r', ((i * 53) % 9 - 4) * .8 + 'deg'); b.append(m, el('span', '', p.c)); b.onclick = () => this.big(i); g.append(b); }); P.append(g);
  }
  big(i) { const { $, snd } = this.io, p = photos.all()[i]; if (!p) return; snd.card(.8); const o = el('div', 'bigp'), f = el('div', 'fr'), m = new Image(); m.src = p.u; m.alt = p.c; const r = el('div', 'row'), x = el('button', 'go alt', '關閉'), d = el('button', 'go alt', '撕掉'); x.onclick = () => o.remove(); d.onclick = () => { if (!d.sure) { d.sure = 1; d.textContent = '真的要撕？'; return; } photos.drop(i); o.remove(); this.show(); }; r.append(x, d); f.append(m, el('p', '', p.c), el('small', '', p.d || '')); o.append(f, r); o.onclick = e => { if (e.target === o) o.remove(); }; $('album').append(o); }
  comic(P) { const seen = this.io.save.d.seen || {}, g = el('div', 'bks'); for (const k in STORIES) { const S = STORIES[k], ok = seen[k], b = el('button', 'bk' + (ok ? '' : ' no')), i = el('i'); if (ok) for (const q of S.p) { const c = el('span'); c.style.background = Array.isArray(q.bg) ? q.bg[1] : { gym: '#dff1f8', locker: '#a3dadb', night: '#3a4a8c', street: '#8fd4f2' }[q.bg] || '#ffe9a8'; (q.who || []).slice(0, 3).forEach((w, n, L) => { const f = face(w.k); f.style.left = 50 + (n - (L.length - 1) / 2) * 38 + '%'; c.append(f); }); i.append(c); } b.append(i, el('b', '', ok ? S.t : '？？？')); if (ok) b.onclick = () => { this.io.snd.card(.8); this.io.read(k).then(() => this.show('comic')); }; g.append(b); } P.append(g, el('p', 'hint', '打聯賽，每比完一天就有新的一篇。')); }
  cup(P) {
    const d = this.io.save.d, C = d.cups || {}, s = el('div', 'shelf'); for (const k in LV) { const q = el('div', 'c' + (C[k] ? '' : ' no')); q.innerHTML = CUP; q.append(el('b', '', LV[k]), el('span', '', C[k] ? `${C[k]} 座` : '還沒有')); s.append(q); } const m = el('div', 'shelf'); for (const k in DRILLS) { const v = d.prac?.[k] || 0, n = v ? medalOf(k, v) : 0, q = el('div', 'c m' + (n ? '' : ' no')); q.innerHTML = this.io.disc(n); q.append(el('b', '', DRILLS[k].n), el('span', '', v ? `最佳 ${v} ${DRILLS[k].unit}` : '還沒練過')); m.append(q); } P.append(el('h3', '', '總冠軍'), s, el('h3', '', '練習場'), m); const H = (d.hist || []).slice(-6).reverse(); if (H.length) { P.append(el('h3', '', '歷屆成績')); const u = el('div', 'his'); for (const h of H) { const r = el('p'); r.append(el('b', '', `第 ${h.n} 季`), `${LV[h.lv]}　第 ${h.r} 名`, el('span', '', h.r === 1 ? '冠軍' : TEAMS[h.c].short + '奪冠')); u.append(r); } P.append(u); }
  }
  // ---- one player ----
  async open(k) {
    this.booth?.stopOrbit();
    this.orbitUI(false);
    this.io.$('kOrbit').hidden = true;
    const { $, show, snd } = this.io, t = teamOf(k); this.k = k; if (!this.booth) this.booth = this.io.booth(); this.booth.on = true; show('card'); this.io.live(this.booth); this.sheet(k); await this.io.load(t); if (this.k !== k || !this.booth.on) return; await this.booth.set(k, t, PAGE[t]); if (this.k !== k || !this.booth.on) return;
    $('kOrbit').hidden = !this.io.arena?.();
    snd.whoosh(.3);
    this.booth.prepare();
    if(this.lossPanel)this.lossPanel.disabled=false;
  }
  leave() { this.io.snd.calls.stopPreview(); this.booth?.close(); this.k = null; this.io.live(null); }
  again(wait) { const L = this.io.save.d.got[this.k] || [], M = L.length ? L : [this.k + ':photo0']; this.booth.play(M[Math.random() * M.length | 0], wait); }
  reactions(k) {
    // Browsing a take in the scrapbook never spends a match reaction.
    const {snd}=this.io, panel=this.lossPanel=el('fieldset','lossPanel');
    panel.disabled=true;
    const title=el('legend','','失誤反應'), row=el('div','lossRow');
    const cause=el('select'), replay=el('button','','重播'), prev=el('button','','上個'), next=el('button','','下個');
    cause.setAttribute('aria-label','失誤原因');
    for(const [key,label] of Object.entries(faultNames))cause.add(new Option(label,key));
    cause.value='slip';
    const counter=el('output'), caption=el('span','lossCaption'), seek=el('input');
    seek.type='range';seek.min=1;seek.max=takes;seek.value=1;
    seek.setAttribute('aria-label','失誤動作編號');
    const read=()=>{counter.textContent=seek.value+' / '+takes;};
    const show=step=>{
      if(panel.disabled||k!==this.k||this.booth?.p?.key!==k)return;
      seek.value=(+seek.value-1+step+takes)%takes+1;
      this.clipButton?.classList.remove('on');this.clipButton=null;
      snd.calls.stopPreview();this.booth.a.mi.hush();
      const action=this.booth.mistake(+seek.value-1,cause.value);
      if(!action)return;
      read();
      caption.textContent=[action.opening,action.manner? action.detail : action.answer,action.reset].join('　·　');
    };
    read();caption.textContent=styleFor(k,PLAYERS[k].voice).habit;
    seek.oninput=read;seek.onchange=cause.onchange=replay.onclick=()=>show(0);
    prev.onclick=()=>show(-1);next.onclick=()=>show(1);
    row.append(cause,prev,replay,next);
    const scrub=el('div','lossSeek');scrub.append(seek,counter);
    panel.append(title,row,scrub,caption);
    return panel;
  }
  sheet(k) {
    this.io.snd.calls.stopPreview();
    const { $, snd, save, bond } = this.io, p = PLAYERS[k], S = $('kSheet'), t = teamOf(k), all = crew(t).filter(q => this.book.has(q)), at = all.indexOf(k); S.replaceChildren(); S.scrollTop = 0; for (const [id, d] of [['kPrev', -1], ['kNext', 1]]) $(id).onclick = () => { snd.whoosh(.3); this.booth.close(); this.booth.on = true; this.open(all[(at + d + all.length) % all.length]); };
    const h = el('div', 'nm2'); h.append(el('i', '', p.no), el('h3', '', p.name)); if (t === 'gale' && k !== 'setter') { const q = el('span', 'hrt'); q.innerHTML = HEART(bond.lv(k)); h.append(q); } S.append(h, el('p', 'ln', `${TEAMS[t].name}　${p.pos}　${p.age} 歲　${Math.round(p.h * 100)} 公分`)); if (p.sp) { const q = el('p', 'sp'); q.append(el('b', '', p.sp), p.tip || ''); S.append(q); }
    const bio=el('dl','playerBio');
    ['個性','興趣','場上習慣'].forEach((label,i)=>bio.append(el('dt','',label),el('dd','',PROFILE[k][i])));
    S.append(bio);
    const g = el('div', 'st'); for (const [q, n] of STAT) { const r = el('span', p[q] > .895 ? 'hi' : '', n), b = el('i'), u = el('u'); u.style.width = Math.round(p[q] * 100) + '%'; b.append(u); r.append(b); g.append(r); } S.append(g);
    S.append(this.reactions(k));
    const got = save.d.got[k] || [], M = signs(k), box = el('div', 'sgs'); S.append(el('h4', '', `慶祝手勢 ${got.length}／${M.length}`), box); M.forEach((id, i) => { const ok = got.includes(id), b = el('button', ok ? '' : 'no', ok ? i + 1 : '？'); if (ok) b.onclick = () => { snd.tap(); for (const e of box.children) e.classList.toggle('on', e === b); this.booth.play(id); }; box.append(b); });
    // The album and match share the same speaker and clip allowlist.
    const events={serve:'發球',mine:'接發',reach:'救球',saved:'救起',ask:'要球',hit:'進攻',block:'攔網',
      good:'得分',tip:'提醒吊球',ready:'準備',win:'獲勝',lose:'落敗',set:'舉球',
      more:'下一球',bitter:'失誤',ok:'鼓勵',sub:'換人',co:'配合',bo:'默契',hold:'提醒',tactics:'戰術提醒'};
    const w=el('div','wds');
    snd.calls.catalog().then(cast=>{
      const rows=cast?.get(PLAYERS[k]?.voice||k);
      if(!rows || this.k!==k || !box.isConnected)return;
      S.append(el('h4','','球員語音'),w);
      for(const [group,title] of Object.entries(events)){
        if(!rows[group])continue;
        const b=el('button','','▶ '+title);
        const heard=rows[group].some(({name})=>save.d.heard[name]);
        if(heard)b.style.borderColor='var(--coral)';
        b.onclick=async()=>{
          snd.start();
          const req=this.auditionId={};
          snd.calls.stopPreview();this.booth?.a.mi.hush();
          if(this.clipButton)this.clipButton.classList.remove('on');
          this.clipButton=b; b.classList.add('on');
          await snd.calls.load(k);
          if(this.auditionId!==req || this.k!==k || this.clipButton!==b || !b.isConnected)return;
          const lip=snd.calls.audition(k,group);
          if(lip && this.booth?.a)this.booth.a.mi.talk(lip);
        };
        w.append(b);
      }
      S.append(el('p','hint','點選情境試聽球員的場上原音。'));
    });
  }
}
