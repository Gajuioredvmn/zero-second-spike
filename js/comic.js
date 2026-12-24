// Four pictures between two matches. Every panel is drawn from the players themselves: a pose in the notation of signs.js, a face, a few strokes of ink round them, and a balloon whose tail finds her mouth.
import * as THREE from './vendor/three.module.min.js';
import { sign } from './signs.js';
import { snap, strike, lens, vec } from './snap.js';
import { STORIES } from './stories.js';

const NAVY = '#1b2a5c', TAU = Math.PI * 2; let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// ---------------- the room behind them ----------------
const ROOM = {
  plain: (g, w, h, c) => { g.fillStyle = c || '#ffe9a8'; g.fillRect(0, 0, w, h); },
  gym: (g, w, h) => { g.fillStyle = '#dff1f8'; g.fillRect(0, 0, w, h); g.fillStyle = '#eef8fb'; for (let i = 0; i < 6; i++) g.fillRect(w * (i * .19 + .02), h * .10, w * .15, h * .34); g.strokeStyle = '#bcdbe6'; g.lineWidth = h * .008; for (let i = 0; i < 6; i++) { g.strokeRect(w * (i * .19 + .02), h * .10, w * .15, h * .34); g.beginPath(); g.moveTo(w * (i * .19 + .095), h * .10); g.lineTo(w * (i * .19 + .095), h * .44); g.stroke(); } g.fillStyle = '#5fc3cc'; g.fillRect(0, h * .66, w, h * .05); g.fillStyle = '#f0cf9a'; g.fillRect(0, h * .71, w, h * .29); g.strokeStyle = 'rgba(200,150,90,.35)'; g.lineWidth = h * .005; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(0, h * (.71 + i * .08)); g.lineTo(w, h * (.71 + i * .08)); g.stroke(); } },
  locker: (g, w, h) => { g.fillStyle = '#eaf3f0'; g.fillRect(0, 0, w, h); const n = 7, b = w / n; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#8fcfd2' : '#a3dadb'; g.fillRect(i * b + b * .03, h * .06, b * .94, h * .82); g.strokeStyle = '#6bb0b5'; g.lineWidth = h * .010; g.strokeRect(i * b + b * .03, h * .06, b * .94, h * .82); g.lineWidth = h * .008; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(i * b + b * .28, h * (.15 + k * .035)); g.lineTo(i * b + b * .72, h * (.15 + k * .035)); g.stroke(); } g.fillStyle = '#fff'; g.fillRect(i * b + b * .78, h * .44, b * .07, h * .10); } g.fillStyle = '#d9c19a'; g.fillRect(0, h * .88, w, h * .12); },
  night: (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#27356e'); q.addColorStop(1, '#4a5a9c'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#7f93d6'; g.fillRect(w * .06, h * .12, w * .30, h * .56); g.fillStyle = '#1c2858'; g.fillRect(w * .08, h * .15, w * .26, h * .50); g.fillStyle = '#ffe9a0'; g.beginPath(); g.arc(w * .26, h * .30, h * .095, 0, TAU); g.fill(); g.fillStyle = '#1c2858'; g.beginPath(); g.arc(w * .235, h * .275, h * .082, 0, TAU); g.fill(); g.fillStyle = '#fff'; for (const [x, y] of [[.12, .24], [.16, .46], [.29, .52], [.12, .56], [.21, .19]]) g.fillRect(w * x, h * y, h * .012, h * .012); g.strokeStyle = '#7f93d6'; g.lineWidth = h * .016; g.beginPath(); g.moveTo(w * .21, h * .14); g.lineTo(w * .21, h * .66); g.stroke(); },
  street: (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h * .7); q.addColorStop(0, '#8fd4f2'); q.addColorStop(1, '#fdf3d8'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; for (const [x, y, r] of [[.16, .22, .07], [.22, .19, .09], [.29, .23, .06], [.76, .30, .06], [.82, .27, .08]]) { g.beginPath(); g.arc(w * x, h * y, h * r, 0, TAU); g.fill(); } g.fillStyle = '#57b9cf'; g.fillRect(0, h * .60, w, h * .14); g.fillStyle = '#fff'; for (let i = 0; i < 7; i++) g.fillRect(w * (.05 + i * .15), h * (.64 + (i % 2) * .05), w * .05, h * .008); g.fillStyle = '#e8dcc4'; g.fillRect(0, h * .74, w, h * .26); g.fillStyle = '#cfc0a2'; g.fillRect(0, h * .74, w, h * .018); },
};
// ---------------- the ink: what a comic draws and a camera never sees ----------------
const drop = (g, x, y, s, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); g.moveTo(0, -s); g.bezierCurveTo(s * .2, -s * .35, s * .62, s * .05, s * .50, s * .48); g.bezierCurveTo(s * .38, s * .95, -s * .38, s * .95, -s * .50, s * .48); g.bezierCurveTo(-s * .62, s * .05, -s * .2, -s * .35, 0, -s); g.closePath(); g.fillStyle = '#d8f1ff'; g.fill(); g.lineWidth = s * .13; g.strokeStyle = '#2a6fb5'; g.stroke(); g.beginPath(); g.arc(-s * .17, s * .38, s * .19, 2.2, 4.2); g.strokeStyle = '#fff'; g.lineWidth = s * .13; g.stroke(); g.restore(); };
const star = (g, x, y, s, c) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, r = i % 2 ? s * .20 : s; g[i ? 'lineTo' : 'moveTo'](x + Math.sin(a) * r, y - Math.cos(a) * r); } g.closePath(); g.fillStyle = c; g.fill(); };
const INK = {
  sweat: (g, q, a = 1, b = -.6) => { drop(g, q.x + q.r * 1.02 * a, q.y + q.r * b, q.r * .30, a * .22); },
  sweats: (g, q) => { for (const [a, b, s] of [[1.05, -.85, .24], [1.28, -.30, .20], [-1.08, -.72, .22]]) drop(g, q.x + q.r * a, q.y + q.r * b, q.r * s, a * .5); },
  vein: (g, q, a = .72, b = -.78) => { const x = q.x + q.r * a, y = q.y + q.r * b, s = q.r * .24; g.lineCap = 'round'; for (const [lw, c] of [[s * .62, '#fff'], [s * .34, '#ff3b1f']]) { g.lineWidth = lw; g.strokeStyle = c; for (let i = 0; i < 4; i++) { const t = i * TAU / 4 + .35; g.beginPath(); g.arc(x + Math.cos(t) * s * 1.05, y + Math.sin(t) * s * 1.05, s * .62, t + Math.PI - .85, t + Math.PI + .85); g.stroke(); } } },
  gloom: (g, q, w, h) => { const G = g.createLinearGradient(0, 0, 0, h * .75); G.addColorStop(0, 'rgba(48,66,140,.72)'); G.addColorStop(1, 'rgba(48,66,140,0)'); g.fillStyle = G; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(27,42,92,.80)'; g.lineWidth = h * .010; for (let i = 0; i < 16; i++) { const x = q.x - q.r * 1.9 + i * q.r * .25; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h * (.10 + .26 * rnd())); g.stroke(); } },
  focus: (g, q, w, h) => { g.fillStyle = NAVY; const R = Math.hypot(w, h), n = 74; for (let i = 0; i < n; i++) { const a = (i + rnd() * .8) / n * TAU, r = q.r * (2.0 + rnd() * 1.2), d = .006 + rnd() * .016; g.beginPath(); g.moveTo(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r); g.lineTo(q.x + Math.cos(a - d) * R, q.y + Math.sin(a - d) * R); g.lineTo(q.x + Math.cos(a + d) * R, q.y + Math.sin(a + d) * R); g.closePath(); g.fill(); } },
  shine: (g, q, w, h) => { for (const [a, b, s] of [[-1.5, -.9, .34], [1.55, -1.0, .42], [1.9, .1, .22], [-1.9, .2, .26], [1.2, -1.5, .2]]) { star(g, q.x + q.r * a, q.y + q.r * b, q.r * s * 1.35, '#fff'); star(g, q.x + q.r * a, q.y + q.r * b, q.r * s, '#ffc832'); } },
  rays: (g, q, w, h) => { g.save(); g.translate(q.x, q.y); const R = Math.hypot(w, h); g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, i * TAU / 14, i * TAU / 14 + TAU / 28); g.closePath(); g.fill(); } g.restore(); },
  speed: (g, q, w, h) => { g.fillStyle = 'rgba(27,42,92,.85)'; for (let i = 0; i < 26; i++) { const y = rnd() * h, l = w * (.15 + rnd() * .35), t = h * (.003 + rnd() * .010), x = rnd() < .5 ? 0 : w - l; g.beginPath(); g.moveTo(x ? w : 0, y - t); g.lineTo(x ? w - l : l, y); g.lineTo(x ? w : 0, y + t); g.fill(); } },
  shock: (g, q) => { g.strokeStyle = '#ffc832'; g.lineCap = 'round'; for (const [lw, c] of [[q.r * .17, NAVY], [q.r * .09, '#ffd23e']]) { g.lineWidth = lw; g.strokeStyle = c; for (const a of [-.62, -.22, .18, .58]) { g.beginPath(); g.moveTo(q.x + Math.sin(a) * q.r * 1.42, q.y - Math.cos(a) * q.r * 1.42); g.lineTo(q.x + Math.sin(a) * q.r * 1.85, q.y - Math.cos(a) * q.r * 1.85); g.stroke(); } } },
  zzz: (g, q) => { g.font = `400 ${q.r * .6}px Vb`; g.fillStyle = NAVY; for (let i = 0; i < 3; i++) { g.save(); g.translate(q.x + q.r * (1.0 + i * .42), q.y - q.r * (.7 + i * .5)); g.rotate(-.2); g.scale(1 + i * .25, 1 + i * .25); g.fillText('Z', 0, 0); g.restore(); } },
  puff: (g, q, a = 1.2) => { for (const [x, y, r] of [[a, .35, .20], [a * 1.28, .22, .15], [a * 1.5, .40, .11]]) { g.beginPath(); g.arc(q.x + q.r * x, q.y + q.r * y, q.r * r, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.lineWidth = q.r * .06; g.strokeStyle = NAVY; g.stroke(); } },
  candy: (g, q, a = 1, b = 1) => { const x = q.x + q.r * a, y = q.y + q.r * b, s = q.r * .30; g.lineWidth = s * .16; g.strokeStyle = NAVY; for (const k of [1, -1]) { g.beginPath(); g.moveTo(x + k * s * .8, y); g.lineTo(x + k * s * 1.65, y - s * .55); g.lineTo(x + k * s * 1.65, y + s * .55); g.closePath(); g.fillStyle = '#ffd1e0'; g.fill(); g.stroke(); } g.beginPath(); g.arc(x, y, s, 0, TAU); g.fillStyle = '#ff6f9a'; g.fill(); g.stroke(); g.beginPath(); g.arc(x, y, s * .5, .4, 4.2); g.strokeStyle = '#fff'; g.stroke(); },
  moon: () => {},
};
// ---------------- words ----------------
function wrap(g, t, max) { const L = []; for (const part of t.split('\n')) { let s = ''; for (const ch of part) { if (g.measureText(s + ch).width > max && s && !'，。！？、…」'.includes(ch)) { L.push(s); s = ch; } else s += ch; } L.push(s); } return L; }
// a balloon as a pen draws it. o: x, y (middle, 0..1), to (whose mouth), k: '' talk, 'loud' shout, 'mind' thought, 'low' small words without a balloon
function balloon(g, w, h, o, q, u) {
  const fs = u * (o.k === 'loud' ? 27 : o.k === 'low' ? 15 : 19) * (o.s || 1); g.font = `400 ${fs}px Vb, "Noto Sans TC", "PingFang TC", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = wrap(g, o.t, w * (o.max || .46)), tw = Math.max(...L.map(s => g.measureText(s).width)), lh = fs * 1.24, th = lh * L.length, rx = tw * .5 + fs * (o.k === 'loud' ? 1.15 : .95), ry = th * .5 + fs * (o.k === 'loud' ? 1.0 : .72), X = clamp(o.x * w, rx + u * 6, w - rx - u * 6), Y = clamp(o.y * h, ry + u * 6, h - ry - u * 6);
  if (o.k === 'low') { g.lineWidth = fs * .34; g.lineJoin = 'round'; g.strokeStyle = '#fff'; L.forEach((s, i) => { g.strokeText(s, X, Y + (i - (L.length - 1) / 2) * lh); }); g.fillStyle = NAVY; L.forEach((s, i) => g.fillText(s, X, Y + (i - (L.length - 1) / 2) * lh)); return; }
  const body = () => { g.beginPath(); if (o.k === 'loud') { const n = 17; for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * TAU, r = i % 2 ? .93 : 1.13 + ((i * 7) % 5) * .035; g[i ? 'lineTo' : 'moveTo'](X + Math.cos(a) * rx * r, Y + Math.sin(a) * ry * r); } } else { const n = 88; for (let i = 0; i <= n; i++) { const a = i / n * TAU, e = 2.75, c = Math.cos(a), s = Math.sin(a), k = 1 + .010 * Math.sin(a * 5 + 1) + .006 * Math.sin(a * 9); g[i ? 'lineTo' : 'moveTo'](X + Math.sign(c) * Math.pow(Math.abs(c), 2 / e) * rx * k, Y + Math.sign(s) * Math.pow(Math.abs(s), 2 / e) * ry * k); } } g.closePath(); };
  const tail = () => { if (!q) return; const mx = q.x, my = q.y + q.r * .35, a = Math.atan2(my - Y, mx - X), d = Math.hypot(mx - X, my - Y), bx = X + Math.cos(a) * rx * .72, by = Y + Math.sin(a) * ry * .72, l = Math.max(0, d - q.r * 1.12), ex = X + Math.cos(a) * l, ey = Y + Math.sin(a) * l, nx = -Math.sin(a), ny = Math.cos(a), t = fs * .46; if (o.k === 'mind') { for (const [f, r] of [[.80, .20], [.93, .13]]) { g.moveTo(X + (ex - X) * f + fs * r, Y + (ey - Y) * f); g.arc(X + (ex - X) * f, Y + (ey - Y) * f, fs * r, 0, TAU); } return; } g.moveTo(bx + nx * t, by + ny * t); g.quadraticCurveTo((bx + ex) / 2 + nx * t * 1.1, (by + ey) / 2 + ny * t * 1.1, ex, ey); g.quadraticCurveTo((bx + ex) / 2 - nx * t * .2, (by + ey) / 2 - ny * t * .2, bx - nx * t, by - ny * t); g.closePath(); };
  g.lineJoin = 'round'; g.strokeStyle = NAVY; g.lineWidth = u * 5; body(); g.stroke(); g.beginPath(); tail(); g.stroke(); g.fillStyle = o.k === 'loud' ? '#ffe04a' : '#fff'; body(); g.fill(); g.beginPath(); tail(); g.fill(); g.fillStyle = NAVY; L.forEach((s, i) => g.fillText(s, X, Y + (i - (L.length - 1) / 2) * lh + fs * .04));
}
// a big word that is a sound
function noise(g, w, h, o, u) { const fs = u * (o.s || 44); g.save(); g.translate(o.x * w, o.y * h); g.rotate((o.r || 0) * Math.PI / 180); g.transform(1, 0, -.18, 1, 0, 0); g.font = `400 ${fs}px Vb, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = fs * .30; g.strokeStyle = '#fff'; g.strokeText(o.t, 0, 0); g.lineWidth = fs * .13; g.strokeStyle = NAVY; g.strokeText(o.t, 0, 0); g.fillStyle = o.c || '#ff5436'; g.fillText(o.t, 0, 0); g.restore(); }

export class Comic {
  constructor(io) { this.io = io; this.fig = new Map(); this.J = new Map(); this.on = false; this.line = Promise.resolve(); }
  // one picture after the other: they share the figures
  turn(f) { const p = this.line.then(f, f); this.line = p.catch(() => {}); return p; }
  async who(k, team) { const id = k + '|' + team; if (!this.fig.has(id)) this.fig.set(id, await this.io.figure(k, team)); return this.fig.get(id); }
  // one panel, w x h in page pixels, u = canvas pixels per page pixel
  async draw(P, w, h, u) {
    seed = 7 + (P.seed || 0) * 131 + P.who.length * 17; const W = Math.round(w * u), H = Math.round(h * u), S = new THREE.Scene(), [cx, cy, ch] = P.fr, D = 5.2, pan = P.cam || [0, 0], cam = lens(cx + Math.sin(pan[0] * Math.PI / 180) * D, cy + pan[1], Math.cos(pan[0] * Math.PI / 180) * D, cx, cy, 0, 2 * Math.atan(ch / 2 / D) * 57.2958), at = { x: cam.position.x, y: cam.position.y, z: cam.position.z }, C = [];
    for (const q of P.who) { const c = await this.who(q.k, q.team || 'gale'), id = q.s + ' @' + (q.f || 'calm'), J = this.J.get(id) || sign(id + ' =99'); this.J.set(id, J); S.add(c.group); const an = strike(c, q.k, { x: q.x || 0, z: q.z || 0, yaw: q.yaw || 0, J, t: q.t ?? 1.2, face: q.f, at: q.at ? vec(q.at[0], q.at[1], q.at[2] ?? .6) : 'cam', cam: at, seed: q.seed }); C.push(c); }
    // the same figure cannot stand in two panels at once, so the picture is taken now
    const pic = snap(this.io.renderer, S, cam, W, H, { dpr: u * .85 }); const spot = i => { const c = C[i], v = vec().copy(c.wp[5]); v.y += .055 * c.scale; const e = vec().copy(v); e.y += .115 * c.scale; v.project(cam); e.project(cam); return { x: (v.x * .5 + .5) * W, y: (.5 - v.y * .5) * H, r: Math.abs(e.y - v.y) * .5 * H }; }, Q = P.who.map((_, i) => spot(i)); for (const c of C) S.remove(c.group);
    const a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = b.width = W; a.height = b.height = H; const g = a.getContext('2d'), k = b.getContext('2d'); g.fillStyle = '#fff'; const [room, col] = Array.isArray(P.bg) ? P.bg : [P.bg]; ROOM[room](g, W, H, col); const under = new Set(['focus', 'rays', 'speed', 'gloom']); for (const [n, i, ...r] of P.ink || []) if (under.has(n)) INK[n](g, Q[i ?? 0] || { x: W / 2, y: H / 2, r: H * .2 }, W, H, ...r); g.drawImage(pic, 0, 0); for (const [n, i, ...r] of P.ink || []) if (!under.has(n)) INK[n](g, Q[i ?? 0], ...(n === 'shine' ? [W, H] : r));
    if (P.cup !== undefined) { const q = Q[P.cup], s = q.r * 2.7, x = q.x - s * .5, y = q.y - q.r * 5.05, z = s / 48; g.save(); g.translate(x, y); g.scale(z, z); g.lineWidth = 4; for (const [d, f, st] of [['M8 7H2.5c0 10 4.5 16.5 11.5 17.5M40 7h5.5c0 10-4.5 16.5-11.5 17.5', '', '#e09a00'], ['M8 3h32c0 17-4.5 29-16 30.5C12.5 32 8 20 8 3Z', '#ffc832'], ['M12 6h6c0 11 1.500 18 4 23-7-3-10-12-10-23Z', '#ffe99a'], ['M21 32h6v8h-6z', '#e09a00'], ['M13 40h22l3 9H10z', '#1b2a5c'], ['M18 43h12v3H18z', '#ffc832']]) { const p = new Path2D(d); if (f) { g.fillStyle = f; g.fill(p); } if (st) { g.strokeStyle = st; g.stroke(p); } } g.restore(); }
    for (const o of P.sfx || []) noise(k, W, H, o, u); for (const o of P.say || []) balloon(k, W, H, o, o.w === undefined ? null : Q[o.w], u); return [a, b];
  }
  // shows a story; resolves when it has been read
  play(id) { return this.turn(() => this.play_(id)); }
  async play_(id) {
    const story = STORIES[id];
    if (!story) return;
    const { $, show, snd, renderer: R } = this.io;
    const box = $('cPan'), screen = document.createElement('canvas');
    const caption = document.createElement('div'), cue = document.createElement('small');
    const ctx = screen.getContext('2d'), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.replaceChildren(screen, caption, cue);
    box.className = 'cinema';
    $('cHead').textContent = story.t;
    $('cGo').classList.add('hide');
    show('comic');
    this.on = true;
    let frame, advance, closed = false;
    const close = () => { closed = true; advance?.(); };
    $('cSkip').onclick = close;
    $('cGo').onclick = close;
    box.onpointerdown = () => { snd.start(); advance?.(); };
    try {
      for (const [index, panel] of story.p.entries()) {
        if (closed) break;
        const scene = new THREE.Scene(), cam = lens(0, 1.6, 3, 0, 1.6, 0, 30);
        const room = document.createElement('canvas');
        room.width = 1440; room.height = 900;
        const g = room.getContext('2d');
        const [bg, col] = Array.isArray(panel.bg) ? panel.bg : [panel.bg];
        ROOM[bg](g, room.width, room.height, col);
        const glow = g.createRadialGradient(530, 230, 40, 530, 230, 1050);
        glow.addColorStop(0, '#fff8d96e'); glow.addColorStop(.62, '#ffead000'); glow.addColorStop(1, '#16245555');
        g.fillStyle = glow; g.fillRect(0, 0, room.width, room.height);
        // Backlight from the high windows and a soft diagonal pool of sunlight.
        g.save();
        g.globalCompositeOperation = 'screen';
        g.transform(1, 0, -.43, 1, 0, 0);
        const ray = g.createLinearGradient(0, 0, 0, 880);
        ray.addColorStop(0, '#fff1ba70'); ray.addColorStop(1, '#ffcd8000');
        g.fillStyle = ray;
        for (const x of [220, 590, 960, 1330, 1700]) {
          g.fillRect(x, 0, 144, 900); g.fillRect(x+159, 0, 22, 900);
        }
        g.restore();
        seed = 119 + 157*index;
        const back = new Set(['focus','rays','gloom','speed']);
        for (const [name] of panel.ink || []) if (back.has(name)) {
          g.save(); g.globalAlpha = .35;
          INK[name](g, { x:720, y:350, r:120 }, room.width, room.height);
          g.restore();
        }
        const actors = [];
        for (const q of panel.who) {
          const c = await this.who(q.k, q.team || 'gale');
          if (closed) break;
          const J = sign(q.s + ' @' + (q.f || 'calm') + ' =99');
          const t = Math.max(.55, (q.t ?? 1.2) - .50);
          const x = (q.x || 0) * (panel.who.length > 1 ? 1.18 : 1);
          const a = strike(c, q.k, { ...q, x, t, J, face: q.f, at: q.at ? vec(...q.at) : 'cam', cam: cam.position });
          a.wristCap(12, 12); c.upload();
          scene.add(c.group);
          a.mi.next = 1.4 + actors.length * .5;
          actors.push({ a, t: t + .3, c, q });
        }
        if (closed) break;
        const texture = new THREE.CanvasTexture(room);
        texture.colorSpace = THREE.SRGBColorSpace;
        scene.background = texture;
        const lines = [...(panel.say || []), ...(panel.sfx || [])];
        if (!lines.length) lines.push({ t: '' });
        const crowd = actors.length > 1;
        const heads = actors.map(({ c }) => c.wp[5].clone().add(vec(0, .055 * c.scale, 0)));
        const mid = heads.reduce((p, h) => p.add(h), vec()).multiplyScalar(1 / heads.length);
        const span = Math.max(...heads.map(h => h.x)) - Math.min(...heads.map(h => h.x));
        const final = index === story.p.length - 1;
        const reach = Math.max(...actors.map(({c}, j) => Math.max(c.wp[9].y, c.wp[16].y) - heads[j].y));
        const duration = lines.reduce((n, l) => n + 1.55 + .095 * l.t.length, .85);
        cue.textContent = '0' + (index + 1) + '   /   0' + story.p.length;
        snd.card(.65);
        let elapsed = 0, last = 0, lineIndex = -1, lastCel = 0;
        try { await new Promise((resolve, reject) => {
          advance = () => { cancelAnimationFrame(frame); advance = null; resolve(); };
          const draw = now => {
            try { render(now); } catch (err) { reject(err); }
          };
          const render = now => {
            const dt = last ? Math.min(.08, (now - last) / 1000) : 0;
            last = now;
            if (!document.hidden) elapsed += dt;
            if (elapsed >= duration && !final) { advance(); return; }
            let i = 0, t = Math.max(0, elapsed - .32);
            while (i + 1 < lines.length && t >= 1.55 + .095 * lines[i].t.length) {
              t -= 1.55 + .095 * lines[i++].t.length;
            }
            const line = lines[i], speaker = line.w ?? Math.floor(actors.length / 2);
            const focus = heads[speaker] || mid;
            if (i !== lineIndex) {
              lineIndex = i;
              caption.textContent = line.t.replace(/\n/g, '');
              actors.forEach(({a}) => a.mi.hush());
              if (line.w !== undefined) {
                const beats = Array.from(line.t, (ch, k) => /[，。！？、…\s]/.test(ch)
                  ? ['_', 0] : ['aienou'[k % 6], .28 + .12 * (k % 3)]);
                actors[speaker]?.a.mi.talk(beats, .095);
              }
              caption.className = line.w === undefined ? 'aside' : '';
              if (!reduced) caption.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}], {duration:230});
            }
            if (final && (i === lines.length - 1 && t > .45)) $('cGo').classList.remove('hide');
            const w = box.clientWidth, h = box.clientHeight;
            if (!w || !h) { frame = requestAnimationFrame(draw); return; }
            const aspect = w / Math.max(1, h);
            const ease = x => { x = clamp(x, 0, 1); return x*x*(3-2*x); };
            const u = reduced ? .5 : ease(elapsed / duration);
            // Establish the group, then cut along the same eye line to the speaker.
            const reverse = crowd && line.w !== undefined && (i > 0 || (!reduced && t > .98));
            const dir = crowd ? (focus.x < mid.x ? 1 : -1) : (index % 2 ? -1 : 1);
            const yaw = dir * (reverse ? .92 - u * .09 : crowd ? .14 - u * .18 : .26 - u * .32);
            const target = mid.clone().lerp(focus, reverse ? .87 : crowd ? .22 * u : 1);
            const height = crowd && !reverse ? Math.max(1.06, (span + .64) / aspect) :
              Math.max(.69, .88 * panel.fr[2], .48 / aspect);
            const dist = (reverse ? 2.30 : crowd ? 3.80 : 2.95) * (1.09 - .17 * u);
            target.y -= Math.min(.54, height * (crowd && !reverse ? .20 : .16));
            if (!crowd && reach > .16) target.y += Math.min(.19, reach - .12);
            target.x += dir * Math.min(.14, aspect * .09) * (1 - .48 * u);
            cam.position.copy(target).add(vec(Math.sin(yaw) * dist, height * (.12 - .09*u), Math.cos(yaw) * dist));
            cam.aspect = aspect;
            cam.fov = 2 * Math.atan(height / (2 * dist) * (1.12 - .16*u)) * 180 / Math.PI;
            cam.lookAt(target); cam.updateProjectionMatrix();
            texture.repeat.set(.88, .91); texture.offset.set(.06 + .075 * yaw, .04 + .018 * u);
            // Animate on twos at 24 fps. Keep the camera fluid and run
            // all five 60 Hz simulation steps for each new drawing.
            const cel = Math.floor(elapsed * 12);
            for (const actor of actors) {
              const { a, c, q } = actor;
              if (cel > lastCel && elapsed < duration) {
                for (let step = 0; step < 5; step++) {
                  actor.t += 1/60;
                  a.update(actor.t, 1/60, 1/60, a.m, {x:0,y:1.5,z:5});
                }
                a.wristCap(12, 12); c.upload();
                if (q.f) a.mi.set(q.f, 9, 99);
                c.shadow.visible = false;
              }
            }
            lastCel = cel;
            // Render to the existing WebGL surface, copying only the film gate.
            const gl = R.domElement, dpr = R.getPixelRatio();
            const scale = Math.min(gl.width / w, gl.height / h, 2);
            const W = Math.max(1, Math.floor(w*scale)), H = Math.max(1, Math.floor(h*scale));
            if (screen.width !== W || screen.height !== H) { screen.width = W; screen.height = H; }
            const old = R.getViewport(new THREE.Vector4());
            R.setViewport(0, 0, W/dpr, H/dpr);
            R.clear(); R.render(scene, cam);
            ctx.drawImage(gl, 0, gl.height-H, W, H, 0, 0, W, H);
            R.setViewport(old);
            // Reaction marks are anchored in the camera's current projection.
            for (const [name, j, ...args] of panel.ink || []) {
              if (back.has(name) || !actors[j]) continue;
              const head = actors[j].c.wp[5].clone().project(cam);
              const mark = {x:W*(.5+.5*head.x), y:H*(.5-.5*head.y), r:H*.124/height};
              if (name === 'candy') mark.x = Math.min(mark.x, W - mark.r * (args[0] + .62)); // on a tall screen it would be cut off at the edge
              ctx.save(); ctx.globalAlpha = .84*ease(elapsed/.4);
              INK[name](ctx, mark, ...(name === 'shine' ? [W,H] : args));
              ctx.restore();
            }
            if (!final || elapsed < duration) frame = requestAnimationFrame(draw);
          };
          frame = requestAnimationFrame(draw);
        }); } finally { texture.dispose(); }
      }
    } finally {
      cancelAnimationFrame(frame);
      this.on = false;
      box.onpointerdown = $('cGo').onclick = $('cSkip').onclick = null;
      box.replaceChildren();
      this.free();
    }
  }
  // one player on a clear ground (menus)
  one(P, w, h, u = 2) { return this.turn(() => this.one_(P, w, h, u)); }
  async one_(P, w, h, u) { const S = new THREE.Scene(), [cx, cy, ch] = P.fr, D = 5.2, cam = lens(cx, cy, D, cx, cy, 0, 2 * Math.atan(ch / 2 / D) * 57.2958), c = await this.who(P.k, 'gale'); S.add(c.group); strike(c, P.k, { yaw: P.yaw, J: sign(P.s + ' @' + P.f + ' =99'), t: 1.2, face: P.f, at: vec(...P.at), cam: { x: cx, y: cy, z: D }, seed: .3 }); const q = snap(this.io.renderer, S, cam, w * u, h * u, { dpr: u * .85 }); this.free(); return q; }
  // everybody round the cup: a photograph for the wall. w x h page pixels
  photo(w, h, u = 2) { return this.turn(() => this.photo_(w, h, u)); }
  async photo_(w, h, u) {
    const B = [['han', -.98, -.42, 14], ['lefty', -.50, -.52, 8], ['ace', 0, -.30, 0], ['elegant', .50, -.52, -8], ['tower', .98, -.42, -14]], F = [['tang', -.92, .42, 12], ['setter', -.46, .50, 6], ['libero', 0, .56, 0], ['quick', .46, .50, -6], ['xia', .92, .42, -12]], up = ['0 up.T.fist hip n-5', '0 fc.U.two hip t6', '0 up.o.five up.o.five n-6', '0 ck.v.two hip t-6', '0 up.T.fist hip n-5'], low = ['0 ck.v.two hip k1 t8', '0 fr.u.thumb hip k1', '0 fc.U.two fc.U.two k1 n-3', '0 up.T.five hip k1 n-5', '0 ck.v.two hip k1 t-6'], M = ['smirk', 'cool', 'haha', 'warm', 'smile'], N = ['tongue', 'wink', 'laugh', 'cheer', 'open'];
    const P = { seed: 3, bg: 'gym', fr: [0, 1.27, 2.02], who: [...B.map(([k, x, z, y], i) => ({ k, x: x * 1.02, z, yaw: y, s: up[i], f: M[i], seed: .1 + i * .17 })), ...F.map(([k, x, z, y], i) => ({ k, x: x * 1.02, z, yaw: y, s: low[i], f: N[i], seed: .15 + i * .16 }))], cup: 2 }; const [a, b] = await this.draw(P, w, h, u); a.getContext('2d').drawImage(b, 0, 0); this.free(); return a;
  }
  free() { for (const c of this.fig.values()) c.free(); this.fig.clear(); }
}
