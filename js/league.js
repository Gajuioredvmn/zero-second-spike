// A season: four teams, everybody meets everybody twice, and the two best play for the cup. The rivals' other matches are worked out here; whoever starts match after match gets tired; and a team you
// have met before remembers whom you like to set.
import { TEAMS, PLAYERS, OPTION_NAME } from './config.js';
import { face } from './faces.js';
import { ALL } from './squad.js';

export const PLAN = [[['gale', 'iron'], ['bolt', 'crown']], [['gale', 'bolt'], ['iron', 'crown']], [['gale', 'crown'], ['iron', 'bolt']], [['iron', 'gale'], ['crown', 'bolt']], [['bolt', 'gale'], ['crown', 'iron']], [['crown', 'gale'], ['bolt', 'iron']]];
const IDS = ['gale', 'iron', 'bolt', 'crown'], FORCE = { iron: 0, bolt: .28, crown: .85 }, INK = { iron: '#ffd15c', bolt: '#a98bf5', crown: '#ee8296', gale: '#ff8a6b' }, LV = { easy: '輕鬆', normal: '普通', hard: '地獄' }, NUM = ['', '一', '二', '三', '四', '五', '六'];
const BEFORE = [null, 'd1', 'd2', 'd3', 'd4', 'd5']; // the comic after each day

export class League {
  constructor(save) { this.save = save; }
  get d() { return this.save.d.lg; } get open() { return !!this.d && !this.d.champ; }
  start(lv) { const n = this.save.d.lgn = (this.save.d.lgn || 0) + 1; this.save.d.lg = { n, lv, day: 0, games: [], tired: {}, mem: {}, form: {}, foe: '', champ: '' }; this.deal(); this.save.put(); }
  // today's rival, or '' when there is nobody left to play
  foe() { const d = this.d; if (!d || d.champ) return ''; if (d.day < 6) { const g = PLAN[d.day].find(q => q.includes('gale')); return g[0] === 'gale' ? g[1] : g[0]; } return d.foe || ''; }
  get final() { return !!this.d && this.d.day >= 6; }
  table() { const T = IDS.map(id => ({ id, w: 0, l: 0, pf: 0, pa: 0 })), at = id => T.find(t => t.id === id); for (const [day, a, b, x, y] of this.d?.games || []) { if (day > 6) continue; const A = at(a), B = at(b); A.pf += x; A.pa += y; B.pf += y; B.pa += x; if (x > y) { A.w++; B.l++; } else { B.w++; A.l++; } } return T.sort((p, q) => q.w - p.w || q.pf - q.pa - p.pf + p.pa || q.pf - p.pf || IDS.indexOf(p.id) - IDS.indexOf(q.id)); }
  // a match nobody watches: who is stronger usually wins
  sim(a, b, T = 11) { const p = 1 / (1 + Math.exp((FORCE[b] - FORCE[a]) * 1.55)), win = Math.random() < p, close = Math.random(), lo = close < .22 ? T - 1 : Math.round(3 + Math.random() * (T - 5)), hi = lo === T - 1 ? T + 1 : T; return win ? [hi, lo] : [lo, hi]; }
  // how everybody feels on the next match day
  deal() { const d = this.d, F = {}; for (const k of ALL) { if (k === 'setter') continue; const t = d.tired[k] || 0, r = Math.random(); F[k] = r < Math.min(.85, (t - 1) * .24) ? -1 : r > (t <= 0 ? .60 : .92) ? 1 : 0; /* the more matches in a row, the likelier she is tired; whoever has rested may have a great day */ if (!F[k]) delete F[k]; } d.form = F; }
  done(score, six, share) {
    const d = this.d, foe = this.foe(), fin = this.final, was = this.table().map(t => t.id); d.games.push([d.day + 1, 'gale', foe, score[0], score[1]]); if (share) d.mem[foe] = share; if (fin) { d.champ = score[0] > score[1] ? 'gale' : foe; this.close(); return { was, fin }; }
    const o = PLAN[d.day].find(q => !q.includes('gale')), [x, y] = this.sim(...o); d.games.push([d.day + 1, o[0], o[1], x, y]); for (const k of ALL) { const n = d.tired[k] || 0; d.tired[k] = six.includes(k) ? n + 1 : Math.max(0, n - 2); } d.day++; this.deal();
    if (d.day === 6) { const T = this.table().map(t => t.id), top = T.slice(0, 2); d.rank = T.indexOf('gale') + 1; if (top.includes('gale')) d.foe = top.find(t => t !== 'gale'); else { const [p, q] = this.sim(top[0], top[1], 15); d.games.push([7, top[0], top[1], p, q]); d.champ = p > q ? top[0] : top[1]; this.close(); } } this.save.put(); return { was, fin, other: [o, x, y] };
  }
  close() { const d = this.d, S = this.save.d; d.rank = d.champ === 'gale' ? 1 : d.foe ? 2 : d.rank; S.hist = [...(S.hist || []), { n: d.n, lv: d.lv, r: d.rank, c: d.champ }].slice(-30); if (d.champ === 'gale') { S.cups = S.cups || {}; S.cups[d.lv] = (S.cups[d.lv] || 0) + 1; } this.save.put(); }
}

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
export const CUP = '<svg viewBox="0 0 48 52"><path d="M8 7H2.500c0 10 4.500 16.500 11.500 17.500M40 7h5.500c0 10-4.500 16.500-11.500 17.500" fill="none" stroke="#e09a00" stroke-width="4"/><path d="M8 3h32c0 17-4.500 29-16 30.500C12.500 32 8 20 8 3Z" fill="#ffc832"/><path d="M12 6h6c0 11 1.500 18 4 23-7-3-10-12-10-23Z" fill="#ffe99a"/><path d="M21 32h6v8h-6z" fill="#e09a00"/><path d="M13 40h22l3 9H10z" fill="#1b2a5c"/><path d="M18 43h12v3H18z" fill="#ffc832"/></svg>';

// ---------------- the page: name plates on a rail, a card full of stamps, and the poster of the next match ----------------
export class LeaguePage {
  constructor(io) { this.io = io; this.L = io.league; const { $, snd } = io; $('lBack').onclick = () => { snd.tap(); io.home(); }; $('lSix').onclick = () => { snd.tap(); io.six(); }; $('lGo').onclick = () => { snd.start(); snd.go(); this.go(); }; }
  // what to do with the big button depends on where the season stands
  go() { const L = this.L; if (!L.d || L.d.champ) { if (!this.pickLv) { this.pickLv = true; this.show(); return; } this.pickLv = false; L.start(this.lv || 'normal'); this.io.story('open').then(() => this.show()); return; } this.io.play(L.foe(), { league: 1, level: L.d.lv, target: L.final ? 15 : 11, final: L.final, know: L.d.mem[L.foe()] }); }
  plates(order) { const box = this.io.$('lTab'), T = this.L.table(), now = T.map(t => t.id), at = order || now; if (!box.childElementCount) { box.append(el('i', 'rail')); for (let i = 0; i < 4; i++) { const r = el('u', '', i + 1); r.style.left = 12.5 + i * 25 + '%'; box.append(r); } this.pl = {}; for (const id of IDS) { const p = el('div', 'plt ' + id), n = el('b'); for (const ch of TEAMS[id].name) n.append(el('span', '', ch)); p.append(el('i', 'nail'), n, el('p'), el('small')); this.pl[id] = p; box.append(p); } }
    for (const t of T) { const p = this.pl[t.id], i = at.indexOf(t.id); p.style.left = 12.5 + i * 25 + '%'; if (!order) { p.children[2].innerHTML = `<b>${t.w}</b>勝<b>${t.l}</b>敗`; const k = t.pf - t.pa; p.children[3].textContent = (k > 0 ? '+' : '') + k; } } return now; }
  card(fresh) {
    const { $ } = this.io, box = $('lCard'), d = this.L.d; box.replaceChildren(); for (let i = 0; i < 7; i++) { const c = el('div', 'st_'), g = i < 6 ? PLAN[i].find(q => q.includes('gale')) : null, foe = g ? (g[0] === 'gale' ? g[1] : g[0]) : d?.foe || '', r = (d?.games || []).find(q => q[0] === i + 1 && q[1] === 'gale'), o = el('i'); c.style.setProperty('--c', foe ? INK[foe] : '#ffe9a8'); if (i === 6) { o.innerHTML = CUP; c.classList.add('cup'); } else o.textContent = i + 1; c.append(o, el('small', '', i < 6 ? TEAMS[foe].short : '冠軍戰'));
      if (r) { const w = r[3] > r[4], s = el('b', w ? 'win' : 'loss'); s.append(el('span', '', w ? '勝' : '敗'), el('em', '', r[3] + ':' + r[4])); s.style.rotate = ((i * 53) % 24 - 12) + 'deg'; if (fresh && i === (d.champ && d.foe ? 6 : d.day - 1)) s.classList.add('new'); c.append(s); } if (d && !d.champ && i === d.day) c.classList.add('now'); box.append(c); }
  }
  poster() {
    const { $, squad } = this.io, L = this.L, d = L.d, box = $('lNext'), foe = L.foe(); box.replaceChildren(); box.className = ''; $('lSix').classList.toggle('hide', !foe); const go = $('lGo'); if (!d || d.champ) {
      const end = d?.champ, pick = !d || this.pickLv; box.className = 'end'; box.style.setProperty('--c', end && !pick ? INK[d.champ] : '#8fd8e2'); if (pick) { this.lv = this.lv || (d ? d.lv : 'easy'); box.append(el('h3', '', '新的一季'), el('p', '', '四隊打兩輪，前兩名爭冠軍。\n這一季要打哪個難度？')); const s = el('div', 'seg'); for (const k in LV) { const b = el('button', this.lv === k ? 'on' : '', LV[k]); b.onclick = () => { this.lv = k; this.io.snd.tap(); this.poster(); }; s.append(b); } box.append(s, el('small', '', { easy: '圈圈收得慢，對手也學得慢。', normal: '對手會記住你愛打什麼。', hard: '圈圈只在畫面上，對手變招變到最後一刻。' }[this.lv])); go.textContent = '開季'; this.pickLv = true; }
      else { const c = el('div', 'big'); c.innerHTML = CUP; if (d.champ === 'gale') { box.classList.add('won_'); this.io.photo(300, 226).then(p => { if (box.isConnected && L.d === d && c.isConnected) { p.className = 'pho'; c.replaceChildren(p); this.io.keep?.(p, d); } }).catch(() => {}); } box.append(c, el('h3', '', d.champ === 'gale' ? '總冠軍！' : `第 ${d.rank} 名`), el('p', '', d.champ === 'gale' ? `第 ${d.n} 季，港灣颶風站上最高的地方。` : `這一季的冠軍是${TEAMS[d.champ].name}。`)); go.textContent = '下一季'; } return; }
    const T = TEAMS[foe], t = L.table().find(q => q.id === foe), m = d.mem[foe]; box.style.setProperty('--c', INK[foe]); const tx = el('div', 'tx'); tx.append(el('span', 'rd', L.final ? '冠軍戰' : `第${NUM[d.day + 1]}輪`), el('h3', '', T.name), el('p', '', T.hint + '。')); if (m) { const k = Object.keys(m).reduce((a, b) => m[b] > m[a] ? b : a); if (m[k] > .34) { const q = el('p', 'mem'); q.append('她們還記得：你愛托', el('b', '', OPTION_NAME[k])); tx.append(q); } } box.append(tx); this.io.portrait(foe).then(c => { if (box.isConnected && L.foe() === foe && !box.querySelector('canvas')) box.prepend(c); }).catch(() => {}); go.textContent = '開打';
    const tired = squad.six.filter(k => d.form[k] < 0).map(k => PLAYERS[k].name), fresh = squad.off().filter(k => d.form[k] > 0).map(k => PLAYERS[k].name); if (tired.length) box.append(el('p', 'tip', `${tired.length > 3 ? tired.length + ' 個先發' : tired.join('、')}有點累${fresh.length ? `，場邊的${fresh.join('、')}狀態超好` : ''}`)); else if (fresh.length) box.append(el('p', 'tip', `場邊的${fresh.join('、')}狀態超好`));
  }
  // after: what done() has returned, when a match has just been played
  show(after) {
    const { $, show, snd, squad } = this.io, d = this.L.d; squad.src = this.L.open ? 'lg' : ''; show('lg'); $('lSea').textContent = d ? `第 ${d.n} 季　${LV[d.lv]}` : ''; this.card(!!after); this.poster(); $('lSixF').replaceChildren(...squad.six.map(k => face(k))); if (!after) { this.plates(); return; }
    this.plates(after.was); const T = [[420, () => snd.stamp?.(4)], [980, () => { const was = after.was.join(), now = this.plates(); if (was !== now.join()) snd.whoosh(.6); }]]; for (const [t, f] of T) setTimeout(() => { if (this.io.at() === 'lg') f(); }, t);
  }
  comic() { const d = this.L.d; if (d.champ) return d.champ === 'gale' ? 'cup' : 'next'; return d.day === 6 ? 'eve' : BEFORE[d.day]; }
}
