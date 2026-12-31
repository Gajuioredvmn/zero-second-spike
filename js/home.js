// The title page: a match poster. The story hangs on the net like a banner, and the six places of the court are the six pages of the game.
import { TEAMS, PLAYERS } from './config.js';
import { face } from './faces.js';

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const S = (b) => `<svg viewBox="0 0 64 64" fill="none" stroke="#1b2a5c" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round">${b}</svg>`;
const BALL = (x, y, r) => `<g transform="translate(${x} ${y}) scale(${r / 20})"><circle r="20" fill="#fff"/><path d="M-19 -6C-8 -12 3 -12 12 -16 6 -20 -2 -21 -8 -18.500 -14 -16 -18 -11 -19 -6Z" fill="#ff5436"/><path d="M12 -16c4 9 5 20 0 32 5-3 8-9 8-16 0-6-3-12-8-16Z" fill="#ffc832"/><path d="M-19 6c9 1 18 6 23 13-9 3-20-2-23-13Z" fill="#2f63d8"/><circle r="20"/></g>`;
export const ICON = {
  bGo: S(`<path d="M5 26h54v7H5z" fill="#fff"/><path d="M9 33v24M22 33v24M35 33v24M48 33v24M6 41h52M6 50h52" stroke-width="2.2"/>${BALL(33, 14, 11.5)}`),
  bUp: S('<path d="M14 5h36v52H14z" fill="#2fc0cf"/><path d="M20 57v4M44 57v4M21 13h14M21 19h14"/><path d="m31 26 4.200 7.900 8.800 1.500-6.200 6.400 1.300 8.900-8.100-4-8.100 4 1.300-8.900-6.200-6.400 8.800-1.500z" fill="#ffc832" transform="translate(1 0)"/>'),
  bPr: S(`${BALL(20, 21, 10.5)}${BALL(43, 21, 10.5)}${BALL(32, 13, 10.5)}<path d="M7 28h50l-6 25H13z" fill="#ff8a6b"/><path d="M20 29l3 23M32 29v23M44 29l-3 23M9 40h46" stroke-width="2.200"/><circle cx="19" cy="58" r="3.200" fill="#fff"/><circle cx="45" cy="58" r="3.200" fill="#fff"/>`),
  bAl: S('<path d="M10 8h40a4 4 0 0 1 4 4v44H14a4 4 0 0 1-4-4z" fill="#a98bf5"/><path d="M10 52a4 4 0 0 1 4-4h40"/><path d="M20 15h25v26H20z" fill="#fff" transform="rotate(-5 32 28)"/><circle cx="32" cy="26" r="5" fill="#ffc832" stroke-width="2.600"/><path d="M23 39c2-7 16-8 18-1" stroke-width="2.600"/>'),
  bLe: S('<path d="M17 9h30v14c0 11-6 18-15 18S17 34 17 23z" fill="#ffc832"/><path d="M17 13H7c0 10 4 15 11 16M47 13h10c0 10-4 15-11 16"/><path d="M32 41v8" stroke-width="7" stroke="#1b2a5c"/><path d="M20 51h24l3 8H17z" fill="#ff5436"/><path d="m32 14 2.600 5.300 5.900.9-4.300 4.100 1 5.800-5.200-2.700-5.200 2.700 1-5.800-4.300-4.100 5.900-.9z" fill="#fff" stroke-width="2.200"/>'),
  bHow: S('<circle cx="29" cy="23" r="17" fill="#ff5436"/><circle cx="29" cy="23" r="9" fill="#fff"/><path d="M29 58c-7-6-13-13-11-16 2-2 6 1 8 4V23c0-5 7-5 7 0v12c6-2 17 1 17 8 0 6-2 10-4 15z" fill="#ffe2cf"/>'),
};
const PAGES = [['bGo', '單場比賽'], ['bLe', '聯賽'], ['bUp', '升級'], ['bPr', '練習場'], ['bAl', '圖鑑'], ['bHow', '怎麼玩']];

export class Home {
  // io: { $, snd, league, growth, open: {id: fn} }
  constructor(io) {
    this.io = io; const { $, snd } = io, F = $('floor'); $('ball0').innerHTML = `<svg viewBox="-22 -22 44 44" stroke="#1b2a5c" stroke-width="2.600" fill="none">${BALL(0, 0, 20)}</svg>`;
    for (const [id, n] of PAGES) { const b = el('button', 'zn'), i = el('i'); b.id = id; i.innerHTML = ICON[id]; b.append(i, el('b', '', n)); b.onclick = () => this.pick(b, io.open[id]); F.insertBefore(b, $('ball0')); }
    // the logo is cut in two: the lower half is a copy that has slipped along the cut
    const L = $('logo'); L.querySelector('.up').after(Object.assign(L.querySelector('.up').cloneNode(true), { className: 'lo' })); L.querySelector('.lo').setAttribute('aria-hidden', 'true');
    $('bLg').onclick = () => { snd.start(); snd.go(); this.wipe(io.open.bLg); };
  }
  // the ball drops onto the place that was touched, and the page turns
  pick(b, f) {
    const { $, snd } = this.io; if (this.busy) return; snd.start(); const B = $('ball0'), C = $('court'), x = b.offsetLeft + b.offsetWidth / 2, y = b.offsetTop + b.offsetHeight * .40; b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); this.busy = 1; const X = x / Math.max(1, $('floor').offsetWidth) * 100;
    B.style.left = X + '%'; B.style.top = y + 'px'; B.animate([{ transform: 'translate(-50%,-260px) scale(1.500)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1,.82)', opacity: 1, easing: 'ease-out' }, { transform: 'translate(-50%,-92px) scale(1.080)', opacity: 1 }], { duration: 250, easing: 'ease-in' }); setTimeout(() => { snd.bounce?.(.5, 0); C.classList.remove('thud'); void C.offsetWidth; C.classList.add('thud'); }, 125); setTimeout(() => { this.busy = 0; this.wipe(f); }, 170);
  }
  // three slanted bars rush across; the page behind them changes while they cover it
  wipe(f) {
    const W = this.io.$('wipe'); if (this.wiping) return f(); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return f(); this.wiping = 1; this.io.snd.whoosh(.5); W.classList.add('on'); const L = [...W.children]; L.forEach((e, i) => e.animate([{ transform: 'translateX(-140%) skewX(-14deg)' }, { transform: 'translateX(0) skewX(-14deg)', offset: .46 }, { transform: 'translateX(0) skewX(-14deg)', offset: .56 }, { transform: 'translateX(140%) skewX(-14deg)' }], { duration: 470, delay: i * 42, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'both' }));
    setTimeout(() => { try { f(); } finally { this.wiping = 0; } }, 262); clearTimeout(this.wt); this.wt = setTimeout(() => W.classList.remove('on'), 640);
  }
  // what stands on the banner
  show() {
    const { $, growth } = this.io, q = this.io.saga(), T = $('bLg'), box = $('tixT'), who = $('tixF');
    box.replaceChildren(el('small', '', q.top), el('b', '', q.main), el('span', '', q.sub)); who.replaceChildren(face(q.foe ? TEAMS[q.foe].cap : 'ace')); T.style.setProperty('--f', q.foe ? TEAMS[q.foe].col.main : '#2fc0cf');
    const n = growth.open(), u = $('bUp'); u.classList.toggle('new', n > 0); u.dataset.n = n || '';
  }
  // whoever is in the picture behind it: her number and her name, printed on the poster
  star(k) { const p = PLAYERS[k], e = this.io.$('tStar'); if (!p || this.k === k) return; this.k = k; e.replaceChildren(el('b', '', p.no), el('h3', '', p.name), el('small', '', p.pos)); e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); }
}
