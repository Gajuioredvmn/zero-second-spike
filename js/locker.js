// Where the team grows: every player has a locker, its door full of stickers. Three strips of them (what her body can do, her own moves, the play with her partner), and next door the rooms of the club.
import { PLAYERS, SP_COL } from './config.js';
import { HOME, ROUTES, PARTNER, ROOMS, PRICE, route } from './growth.js';
import { jumpGain } from './reach.js';
import { face } from './faces.js';

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const SIGN = { pow: '力', jump: '跳', rec: '接', spd: '速', sta: '體', feel: '手', cmd: '招', gas: '氣', cmd2: '精', art: '魂', near: '默', duo: '合', duo2: '極' };
// how each of them stands in her own door
const POSE = {
  ace: ['0 up.T.fist hip n-5', 'smirk', -14], setter: ['0 fr.u.thumb hip', 'warm', 12], quick: ['0 up.T.five hip n-5', 'open', -10], lefty: ['0 ck.v.two hip t8', 'smile', 14], elegant: ['0 ck.v.two hip t-6', 'warm', -12],
  tower: ['0 fc.U.two hip t6', 'cool', 10], libero: ['0 fc.U.two fc.U.two n-3', 'laugh', 0], xia: ['0 ck.v.two hip t-6', 'cheer', 12], han: ['0 up.T.fist hip n-5', 'smirk', 14], tang: ['0 ck.v.two hip t8', 'wink', -12],
};
const ROOM_ART = {
  gym: '<rect x="4" y="62" width="112" height="6" rx="3" fill="#1b2a5c"/><path d="M22 34h76" stroke="#1b2a5c" stroke-width="6"/><g fill="#ff5436" stroke="#1b2a5c" stroke-width="3.500"><rect x="26" y="14" width="10" height="40" rx="4"/><rect x="84" y="14" width="10" height="40" rx="4"/></g><g fill="#ffc832" stroke="#1b2a5c" stroke-width="3.500"><rect x="15" y="21" width="10" height="26" rx="4"/><rect x="95" y="21" width="10" height="26" rx="4"/></g><path d="M50 62V40M70 62V40" stroke="#1b2a5c" stroke-width="5"/>',
  film: '<rect x="18" y="8" width="84" height="48" rx="5" fill="#fff" stroke="#1b2a5c" stroke-width="4"/><path d="M27 44h66M27 26h66M60 26v24" stroke="#2fc0cf" stroke-width="3"/><circle cx="44" cy="20" r="4.500" fill="#ff5436"/><path d="m44 20 34 24" stroke="#ff5436" stroke-width="3.500" stroke-dasharray="6 5"/><circle cx="78" cy="44" r="6" fill="none" stroke="#ff5436" stroke-width="3.500"/><path d="M60 56v8M42 67h36" stroke="#1b2a5c" stroke-width="5"/>',
  lounge: '<path d="M22 40V26a8 8 0 0 1 8-8h60a8 8 0 0 1 8 8v14" fill="#ff9fb8" stroke="#1b2a5c" stroke-width="4"/><path d="M12 38a8 8 0 0 1 16 0v8h64v-8a8 8 0 0 1 16 0v22H12z" fill="#ff7f9f" stroke="#1b2a5c" stroke-width="4"/><path d="M22 60v7M98 60v7" stroke="#1b2a5c" stroke-width="5"/><path d="M50 32h20v9a7 7 0 0 1-7 7h-6a7 7 0 0 1-7-7z" fill="#fff" stroke="#1b2a5c" stroke-width="3"/><path d="M56 26c-2-3 2-4 0-8M64 26c-2-3 2-4 0-8" stroke="#1b2a5c" stroke-width="2.600"/>',
};

export class Locker {
  // io: { $, show, snd, growth, home(), pic(pose, w, h) }
  constructor(io) { this.io = io; this.G = io.growth; this.k = 'me'; this.tab = 'team'; this.pics = {}; const { $, snd } = io; $('gBack').onclick = () => { snd.tap(); (this.back || io.home)(); }; for (const [id, t] of [['gT1', 'team'], ['gT2', 'club']]) $(id).onclick = () => { if (this.tab === t) return; this.tab = t; snd.card(.6); this.draw(); }; }
  show(back, k) { this.back = back; this.tab = 'team'; if (k) this.k = k; else { const w = HOME.find(q => this.open(q)); if (w && !this.open(this.k)) this.k = w; } this.sel = null; this.io.show('grow'); this.draw(); }
  open(k) { return Object.keys(ROUTES).some(r => this.G.can(k, r, this.G.next(k, r))); }
  draw() {
    const { $ } = this.io, G = this.G; $('gT1').classList.toggle('on', this.tab === 'team'); $('gT2').classList.toggle('on', this.tab === 'club'); $('gCash').textContent = `經費 ${G.d.money} 萬`; $('grow').dataset.tab = this.tab; const B = $('gBody'); if (this.tab === 'club') { B.replaceChildren(...this.rooms()); return; }
    const R = el('div', 'gW'); for (const k of HOME) { const lv = G.at(k).lv, b = el('button', 'gw' + (k === this.k ? ' on' : '') + (this.open(k) ? ' new' : '')); b.style.setProperty('--c', SP_COL[k]); b.append(face(k), el('b', '', lv)); b.setAttribute('aria-label', `${PLAYERS[k].name}，${lv} 級`); b.onclick = () => { if (k === this.k) return; this.k = k; this.sel = null; this.io.snd.tap(); this.draw(); }; R.append(b); }
    const D = el('div', 'gD'); D.append(this.hero(), this.tree(), this.info()); const old = B.querySelector('.gW')?.scrollLeft || 0; B.replaceChildren(R, D); R.scrollLeft = old; const on = R.querySelector('.on'); if (on && (on.offsetLeft < R.scrollLeft + 8 || on.offsetLeft + on.offsetWidth > R.scrollLeft + R.clientWidth - 8)) R.scrollLeft = on.offsetLeft - R.clientWidth / 2 + on.offsetWidth / 2;
  }
  hero() {
    const G = this.G, k = this.k, p = PLAYERS[k], a = G.at(k), n = G.points(k), H = el('div', 'gH'), t = el('div', 'gHt'); H.style.setProperty('--c', SP_COL[k]); H.append(el('i', 'gNo', p.no));
    const bar = el('div', 'gX'), f = el('i'); f.style.width = Math.round((a.top ? 1 : a.xp / a.need) * 100) + '%'; bar.append(f); const lv = el('p', 'gL'); lv.append(el('b', '', a.lv), '級', el('small', '', a.top ? '練到頂了' : `再 ${a.need - a.xp} 經驗升級`)); t.append(el('h3', '', p.name), el('small', 'gP', p.pos), lv, bar); { const r = el('span', 'gNr'); r.append(el('span', 'gN' + (n ? ' on' : ''), n ? `還有 ${n} 點可以學` : '點數用完了')); if ((G.d.got[k] || []).length) { const b = el('button', 'gRe', '重練'); b.onclick = () => this.again(); r.append(b); } t.append(r); } H.append(t);
    this.pic(k).then(c => { if (H.isConnected && !H.querySelector('canvas')) { const q = document.createElement('canvas'); q.width = c.width; q.height = c.height; q.getContext('2d').drawImage(c, 0, 0); H.append(q); } }).catch(() => {}); return H;
  }
  pic(k) { if (!this.pics[k]) { const [s, f, yaw] = POSE[k] || Object.values(POSE)[(HOME.indexOf(k) + 10) % 10]; this.pics[k] = this.io.pic({ k, yaw, s, f, at: [0, 1.6, 3], fr: [.02, 1.45, .80] }, 236, 190); this.pics[k].catch(() => { delete this.pics[k]; }); } return this.pics[k]; }
  tree() {
    const G = this.G, k = this.k, T = el('div', 'gR'); for (const r in ROUTES) { const C = el('div', 'gC ' + r), L = route(k, r), nx = G.next(k, r); C.append(el('h4', '', ROUTES[r])); const S = el('div', 'gS'); S.style.setProperty('--n', L.length); S.style.setProperty('--u', (nx < 0 ? L.length : nx) / L.length); L.forEach((s, i) => { const got = G.has(k, s.id), b = el('button', 'nd' + (s.big ? ' big' : '') + (got ? ' got' : i === nx ? ' next' : '') + (G.can(k, r, i) ? ' can' : '') + (this.sel && this.sel[0] === r && this.sel[1] === i ? ' sel' : '')); b.append(el('i', '', SIGN[s.s || s.id]), el('span', '', s.n)); b.style.setProperty('--r', ((i * 37 + r.length * 11) % 13 - 6) + 'deg'); b.onclick = () => { this.sel = [r, i]; this.io.snd.tap(); this.draw(); }; S.append(b); }); C.append(S); T.append(C); } return T;
  }
  info() {
    const G = this.G, k = this.k, B = el('div', 'gI'); if (!this.sel) for (const r in ROUTES) { const i = G.next(k, r); if (G.can(k, r, i)) { this.sel = [r, i]; break; } } if (!this.sel) { const r = Object.keys(ROUTES).find(q => G.next(k, q) >= 0) || 'body'; this.sel = [r, Math.max(0, G.next(k, r))]; }
    const [r, i] = this.sel, s = route(k, r)[i], got = G.has(k, s.id), nx = G.next(k, r) === i, tx = el('div', 'gIt'); tx.append(el('h4', '', s.v ? `${s.n} +${Math.round(s.v * 100)}` : s.n), el('p', '', s.s==='jump'&&!got?jumpGain(PLAYERS[k].jump+(this.io.cardUp?.()||G.up())[k].jump,s.v):s.v ? s.t + '。' : s.t)); if (s.id === 'cmd') tx.append(el('small', '', '學會以後，它會出現在按鈕旁邊。')); if (s.id === 'duo') { const q = PLAYERS[PARTNER[k]].name; tx.append(el('small', '', G.has(PARTNER[k], 'duo') ? `${q}已經學會了` : `${q}還沒學`)); } B.append(tx);
    if (got) B.append(el('span', 'gOk', '學會了')); else { const c = G.can(k, r, i), b = el('button', 'go' + (c ? '' : ' no'), c ? `學！${s.cost} 點` : nx ? `要 ${s.cost} 點` : '先學前面'); b.disabled = !c; if (c) b.onclick = () => this.learn(r, i); B.append(b); } return B;
  }
  // back to the start: asked once, on the spot
  again() {
    const { snd } = this.io, k = this.k, n = this.G.spent(k), B = this.io.$('gBody').querySelector('.gI'); snd.card(.6); B.replaceChildren(); const t = el('div', 'gIt'); t.append(el('h4', '', '全部重練'), el('p', '', `${PLAYERS[k].name}學過的會清掉，${n} 點全部拿回來，再重新選。`)); const a = el('button', 'go', '重練'), b = el('button', 'go alt', '不要'), r = el('div', 'gRw'); a.onclick = () => { this.G.again(k); this.sel = null; snd.start(); snd.boom?.(.5); this.draw(); }; b.onclick = () => { snd.tap(); this.draw(); }; r.append(b, a); B.append(t, r); B.scrollIntoView({ block: 'nearest' });
  }
  learn(r, i) {
    const { snd } = this.io, k = this.k, s = this.G.learn(k, r, i); if (!s) return; snd.start(); const n = this.G.next(k, r); this.sel = [r, i]; this.draw(); const C = this.io.$('gBody').querySelectorAll('.gC')[Object.keys(ROUTES).indexOf(r)], b = C.querySelectorAll('.nd')[i]; b.classList.add('slap'); snd.stamp?.(4); navigator.vibrate?.([24, 30, 40]); if (s.big) { snd.boom?.(.6); const D = this.io.$('gBody').querySelector('.gD'); D.classList.add('jolt'); }
    clearTimeout(this.nt); this.nt = setTimeout(() => { if (this.k !== k || !b.isConnected) return; const w = n >= 0 && this.G.can(k, r, n) ? [r, n] : null; if (w) { this.sel = w; this.draw(); } }, 1500);
  }
  rooms() {
    const G = this.G; return [Object.assign(el('p', 'gHint'), { textContent: '打比賽會有經費，贏了拿得多。' }), ...Object.keys(ROOMS).map(id => { const R = ROOMS[id], l = G.d.room[id], c = PRICE[l], D = el('div', 'rm ' + id), pic = el('i', 'ra'), t = el('div'), pips = el('span', 'pp'); pic.innerHTML = `<svg viewBox="0 0 120 76" fill="none" stroke-linecap="round" stroke-linejoin="round">${ROOM_ART[id]}</svg>`; for (let i = 0; i < 3; i++) pips.append(el('i', i < l ? 'on' : '')); const h = el('h3', '', R.n); h.append(pips); t.append(h, el('p', '', R.t[l] + '。')); if (c !== undefined) t.append(el('p', 'up', '擴建後：' + R.t[l + 1])); D.append(pic, t);
      if (c === undefined) t.append(el('span', 'gOk', '最大了')); else { const ok = G.d.money >= c, b = el('button', 'go' + (ok ? '' : ' no'), ok ? `擴建 ${c} 萬` : `要 ${c} 萬`); b.disabled = !ok; if (ok) b.onclick = () => { if (!G.build(id)) return; this.io.snd.start(); this.io.snd.stamp?.(4); this.io.snd.boom?.(.5); this.draw(); this.io.$('gBody').querySelector('.rm.' + id).classList.add('jolt'); }; t.append(b); } return D; })];
  }
}

// ---------- after a match: who has grown by how much ----------
export function gainRow(L, cash) {
  const W = el('div', 'gG'), R = el('div', 'gGr'); W.append(R); L.forEach((q, i) => { const c = el('div', 'gg' + (q.to.lv > q.from.lv ? ' up' : '')), b = el('span', 'gX'), f = el('i'), a = q.from, z = q.to; f.style.width = a.xp / a.need * 100 + '%'; b.append(f); c.style.setProperty('--d', (.5 + i * .07) + 's'); c.append(face(q.k), el('b', '', '+' + q.n), b, el('small', '', z.lv > a.lv ? `${z.lv} 級！` : `${z.lv} 級`)); R.append(c);
    setTimeout(() => { if (!c.isConnected) return; if (z.lv > a.lv) { f.style.width = '100%'; setTimeout(() => { f.style.transition = 'none'; f.style.width = '0%'; void f.offsetWidth; f.style.transition = ''; f.style.width = (z.top ? 1 : z.xp / z.need) * 100 + '%'; c.classList.add('done'); }, 460); } else f.style.width = (z.top ? 1 : z.xp / z.need) * 100 + '%'; }, 600 + i * 70); });
  if (cash) W.append(el('p', 'gM', `經費 +${cash} 萬`)); return W;
}
