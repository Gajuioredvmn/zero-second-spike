// Who plays: the line-up, how everybody feels today, and the coach's board with a magnet for every player.
import { PLAYERS, TEAMS, SP_COL } from './config.js';
import { face } from './faces.js';

const HOME = TEAMS.gale, GROUP = { 舉球: 'S', 自由球員: 'L', 快攻: 'M', 攔中: 'M' }, grp = k => GROUP[PLAYERS[k]?.pos] || 'W', ROLE = ['S', 'W', 'M', 'W', 'W', 'M']; // places in the rotation: setter, wing, middle, wing (opposite the setter), wing, middle
export const ALL = [...HOME.six, ...HOME.bench], fits = (a, b) => grp(a) === grp(b);
const right = six => Array.isArray(six) && six.length === 6 && new Set(six).size === 6 && six.every((k, i) => ALL.includes(k) && grp(k) === ROLE[i]);

export class Squad {
  constructor(save) { this.save = save; } check() { const d = this.save.d; if (!right(d.six)) d.six = HOME.six.slice(); if (!(d.turn >= 0 && d.turn < 6)) d.turn = 0; if (!d.form || typeof d.form !== 'object') this.newDay(); }
  get six() { return this.save.d.six; } get turn() { return this.save.d.turn; } get form() { return this.src === 'lg' && this.save.d.lg ? this.save.d.lg.form : this.save.d.form; }
  off(six = this.six) { return ALL.filter(k => !six.includes(k)); }
  // after every match the cards are dealt again: two have a great day, two are tired, never the same two again
  newDay() { const d = this.save.d, was = d.form || {}, L = [...ALL, HOME.libero].map(k => [Math.random() + (was[k] ? .45 : 0), k]).sort((a, b) => a[0] - b[0]).map(q => q[1]); d.form = { [L[0]]: 1, [L[1]]: 1, [L[2]]: -1, [L[3]]: -1 }; this.save.put(); }
  set(six, turn) { if (right(six)) this.save.d.six = six.slice(); this.save.d.turn = ((turn % 6) + 6) % 6; this.save.put(); }
}

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }, NS = 'http://www.w3.org/2000/svg';
const SPOT = { 1: [82, 73], 2: [82, 24], 3: [50, 24], 4: [18, 24], 5: [18, 73], 6: [50, 73] }; // the court as the coach draws it: net on top
const RIM = { S: '#2fc0cf', W: '#ff5436', M: '#1b2a5c', L: '#ffc832' };
const FLAME = '<svg viewBox="0 0 20 24"><path d="M10.6.6c1 4.300-3.400 5.900-4.600 9.300-.5 1.500-.2 2.700.3 3.600C4.600 12.900 4 11.500 4 10 1.800 11.900.8 14.300.8 16.300c0 4.300 4.100 7.100 9.200 7.100s9.200-2.900 9.200-7.300c0-3.300-1.900-5.200-3.300-7.100.1 1.400-.2 2.400-.9 3.200C15.200 7.200 13.500 3 10.600.6Z" fill="#ff5436"/><path d="M10.300 11.500c.3 2-2.900 3.200-2.900 6.100 0 2 1.300 3.300 2.900 3.300s3-1.300 3-3.200c0-2.700-2.200-3.700-3-6.200Z" fill="#ffd23e"/></svg>';
const DROP = '<svg viewBox="0 0 20 24"><path d="M10 1C7 6.500 2.500 10.300 2.500 15.300a7.500 7.500 0 0 0 15 0C17.500 10.300 13 6.500 10 1Z" fill="#4aa8e8"/><path d="M6.300 15.200c0 2.300 1.400 3.900 3.400 4.300" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';
export const moodOf = f => f > 0 ? ['up', FLAME, '狀態超好'] : f < 0 ? ['dn', DROP, '有點累'] : ['', '', ''];
// a line as a marker draws it: not quite straight
const wob = (x0, y0, x1, y1, seed) => { let s = seed * 9301 + 49297, d = `M${x0} ${y0}`; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280 - .5, n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 46)); for (let i = 1; i <= n; i++) { const a = (i - .5) / n, b = i / n; d += `Q${(x0 + (x1 - x0) * a + r() * 3.4).toFixed(1)} ${(y0 + (y1 - y0) * a + r() * 3.4).toFixed(1)} ${(x0 + (x1 - x0) * b + (i < n ? r() * 1.6 : 0)).toFixed(1)} ${(y0 + (y1 - y0) * b + (i < n ? r() * 1.6 : 0)).toFixed(1)}`; } return d; };
const COURT = (() => { const p = (d, c, w, o = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${o}/>`; let net = ''; for (let i = 0; i < 20; i++) net += `M${14 + i * 19.6} 9l9.800 10M${23.800 + i * 19.6} 9l-9.800 10`; return `<svg class="ct" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">${p(net, '#9fb4c6', 1.6)}${p(wob(8, 8, 392, 7, 3), '#1b2a5c', 4)}${p(wob(9, 20, 391, 20, 5), '#1b2a5c', 2.2)}${p(wob(14, 26, 12, 292, 7), '#ff5436', 3.4)}${p(wob(387, 26, 388, 292, 8), '#ff5436', 3.4)}${p(wob(12, 292, 388, 291, 9), '#ff5436', 3.4)}${p(wob(14, 126, 387, 125, 11), '#ff5436', 2.6, 'stroke-dasharray="9 7"')}</svg>`; })();

// The board. o: six, slots (place of each of the six, 1..6), off (who is not playing), form, left (changes left, Infinity before the match), free (may two on the court change places?), at (page point -> stage point), pick(key), swap(out, in)
export class Board {
  constructor(o) { this.o = o; this.six = o.six.slice(); this.slots = o.slots.slice(); this.off = o.off.slice(); this.left = o.left ?? Infinity; this.sel = null; this.mg = {}; const e = this.el = el('div', 'tb'); e.innerHTML = COURT; const T = this.tray = el('div', 'tray'); T.append(el('i', 'pen'), el('i', 'pen b'), el('i', 'rub')); e.append(T); [...this.six, ...this.off].forEach((k, i) => this.magnet(k, i)); this.ballE = el('i', 'srv'); this.ballE.innerHTML = '<svg viewBox="-50 -50 100 100"><circle r="47" fill="#fff"/><path d="M-6-46C6-20 4 10-24 40M-46-8C-20-12 6 0 26 38M16-44C-2-20 0 6 44 14" fill="none" stroke="#1f6dff" stroke-width="7"/><circle r="46" fill="none" stroke="#1b2a5c" stroke-width="6"/></svg>'; e.append(this.ballE); this.lay(true); }
  magnet(k, i) {
    const p = PLAYERS[k], b = el('button', 'mg'), c = el('span', 'cl'), [cl, sv, tx] = moodOf(this.o.form?.[k]); b.style.setProperty('--rim', RIM[grp(k)]); b.style.setProperty('--r', ((i * 37) % 7 - 3) + 'deg'); c.append(face(k)); b.append(c, el('b', 'no', p.no), el('span', 'nm', p.name)); if (cl) { const f = el('i', 'fm ' + cl); f.innerHTML = sv; b.append(f); } { const v = this.o.sta?.(k); if (v !== undefined) { const u = el('u', v < .25 ? 'lo' : v < .5 ? 'md' : ''), i = el('i', 'v'); i.style.width = Math.round(v * 100) + '%'; u.append(i); b.append(u); } } b.setAttribute('aria-label', `${p.name}，${p.pos}${tx ? '，' + tx : ''}`); this.mg[k] = b; this.el.append(b);
    let id = null, sx = 0, sy = 0, moved = false; b.onpointerdown = e => { if (this.lock) return; id = e.pointerId; [sx, sy] = this.o.at(e); moved = false; try { b.setPointerCapture(id); } catch (x) {} }; b.onpointermove = e => { if (e.pointerId !== id) return; const [x, y] = this.o.at(e), dx = x - sx, dy = y - sy; if (!moved && Math.hypot(dx, dy) < 9) return; if (!moved) { moved = true; this.choose(k); b.classList.add('up'); } b.style.translate = `${dx}px ${dy}px`; this.over([b.offsetLeft + b.offsetWidth / 2 + dx, b.offsetTop + b.offsetHeight / 2 + dy], k); };
    const end = e => { if (e.pointerId !== id) return; id = null; b.classList.remove('up'); b.style.translate = ''; if (moved && e.type === 'pointerup' && this.aim) this.trade(k, this.aim); this.mark(null); if (moved) this.skipClick = performance.now(); }; b.onpointerup = end; b.onpointercancel = end;
    b.onclick = () => { if (this.lock || performance.now() - (this.skipClick || -999) < 250) return; if (this.sel && this.sel !== k && this.may(this.sel, k)) { const a = this.sel; this.choose(null); this.trade(a, k); } else this.choose(this.sel === k ? null : k); };
  }
  // may these two change places? one of them must be on the court; during a match only somebody from the bench can come in
  may(a, b) { if (a === b || !fits(a, b)) return false; const A = this.six.includes(a), B = this.six.includes(b); return A && B ? !!this.o.free : (A || B) && this.left > 0; }
  over(q, k) { let best = null, bd = 74; for (const j in this.mg) if (j !== k && this.may(k, j)) { const m = this.mg[j], d = Math.hypot(m.offsetLeft + m.offsetWidth / 2 - q[0], m.offsetTop + m.offsetHeight / 2 - q[1]); if (d < bd) { bd = d; best = j; } } this.mark(best); }
  mark(j) { if (this.aim === j) return; this.aim = j; for (const k in this.mg) this.mg[k].classList.toggle('aim', k === j); if (j) this.o.tick?.(); }
  choose(k) { this.sel = k; for (const j in this.mg) { this.mg[j].classList.toggle('sel', j === k); this.mg[j].classList.toggle('may', !!k && this.may(k, j)); this.mg[j].classList.toggle('no_', !!k && j !== k && !this.may(k, j)); } this.o.pick?.(k); }
  trade(a, b) {
    if (!this.may(a, b)) return; const i = this.six.indexOf(a), j = this.six.indexOf(b); if (i >= 0 && j >= 0) { this.six[i] = b; this.six[j] = a; } else { const on = i >= 0 ? a : b, inn = i >= 0 ? b : a, n = Math.max(i, j); this.six[n] = inn; this.off[this.off.indexOf(inn)] = on; if (this.left !== Infinity) this.left--; this.o.swap?.(on, inn); } this.choose(null); this.o.pick?.(i >= 0 && j < 0 ? b : a); this.lay(); this.o.snd?.(); this.o.change?.();
  }
  turn() { this.slots = this.slots.map(s => s === 1 ? 6 : s - 1); this.lay(); this.o.snd?.(); this.o.change?.(); }
  lay(now) {
    const put = (k, x, y, tray) => { const m = this.mg[k]; m.style.left = x + '%'; m.style.top = y; m.classList.toggle('tr', !!tray); if (!now) { m.classList.remove('hopp'); void m.offsetWidth; m.classList.add('hopp'); } }; this.six.forEach((k, i) => { const [x, y] = SPOT[this.slots[i]]; put(k, x, `calc((100% - var(--tray)) * ${y / 100})`); if (this.slots[i] === 1) { this.ballE.style.left = x + 11 + '%'; this.ballE.style.top = `calc((100% - var(--tray)) * ${y / 100} - 34px)`; } });
    const n = this.off.length; this.off.forEach((k, i) => put(k, n === 3 ? [20, 50, 80][i] : (i + 1) / (n + 1) * 100, `calc(100% - var(--tray) * .50)`, 1));
  }
}

const STAT = [['pow', '扣球'], ['jump', '彈跳'], ['spd', '速度'], ['rec', '接球'], ['blk', '攔網'], ['srv', '發球']];
// everything worth knowing about her on one card
export function card(key, form, note) {
  const p = PLAYERS[key], e = el('div', 'pc'), f = form?.[key] || 0, [cl, sv, tx] = moodOf(f), pic = el('span', 'pic'); e.style.setProperty('--sc', SP_COL[key] || '#ffc832'); pic.append(face(key)); const t = el('div', 'tx'), h = el('h3', '', p.name), s = el('p', 'ln', `${p.no} 號　${p.pos}　${Math.round(p.h * 100)} 公分`); if (cl) { const q = el('i', 'fm ' + cl); q.innerHTML = sv; const w = el('span', 'md ' + cl); w.append(q, tx); h.append(w); }
  const sp = el('p', 'sp'); sp.append(el('b', '', p.sp || ''), p.tip || ''); const g = el('div', 'st'); for (const [k, n] of STAT) { const r = el('span', '', n), b = el('i'), u = el('u'), v = Math.max(.05, Math.min(1, p[k] + f * .055)); u.style.width = Math.round(v * 100) + '%'; if (v > .895) r.className = 'hi'; b.append(u); r.append(b); g.append(r); } t.append(h, s, sp); e.append(pic, t, g); if (note) e.append(el('p', 'nt', note)); return e;
}
