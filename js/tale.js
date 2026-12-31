// Runs the story in the town: what comes next, who is out today, what happens when she meets somebody, and what it was worth.
import { TEAMS, PLAYERS, SP_COL, RIVALS } from './config.js';
import { HELLO, CHAPTERS, AFTER, AGAIN, PROWL, GOALS_OF, FRIENDS, WORK, INFO, HALL, OFFICE, LIFT } from './saga.js';
import { STREET } from './streetfolk.js';
import { GOALS } from './street.js';
import { AREAS, COURTS } from './town.js';
import { HOME } from './growth.js';
import { DRILLS } from './drill.js';
import { gainRow } from './locker.js';
import { face } from './faces.js';

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const CN = ['', '一', '二', '三', '四', '五', '六', '七', '八'], REST = 2; // a beaten team comes back after two other matches
const SVG = {
  map: '<svg viewBox="0 0 48 48" fill="none" stroke="#1b2a5c" stroke-width="3" stroke-linejoin="round"><path d="M5 11l12-5 14 5 12-5v31l-12 5-14-5-12 5z" fill="#8fd6a0"/><path d="M17 6v31M31 11v31"/><path d="M24 13c-4 0-7 3-7 6.500 0 5 7 11 7 11s7-6 7-11c0-3.500-3-6.500-7-6.500z" fill="#ff5436"/><circle cx="24" cy="19.500" r="2.600" fill="#fff"/></svg>',
  menu: '<svg viewBox="0 0 48 48" fill="none" stroke="#1b2a5c" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M9 7h25a5 5 0 0 1 5 5v30H14a5 5 0 0 1-5-5z" fill="#ffc832"/><path d="M9 37a5 5 0 0 1 5-5h25M17 14h13M17 21h9"/></svg>',
};

export class Tale {
  // io: { $, show, snd, save, growth, bond, world, load, street, league, drill, film, locker, six, wipe, home, photo }
  constructor(io) {
    this.io = io; const { $, snd } = io, d = io.save.d; const S = this.S = d.saga = { ch: 0, st: 0, trio: [], at: [10, 11], n: {}, rest: {}, talk: {}, work: {}, info: {}, fights: 0, lost: 0, ...(d.saga || {}) }; const T3 = TEAMS.gale.six; if (S.trio.length !== 3 || S.trio[0] !== 'me' || new Set(S.trio).size < 3 || !S.trio.every(k => HOME.includes(k))) S.trio = ['me', ...[T3[0], T3[1], T3[2]].filter(k => k !== 'me').slice(0, 2)];
    $('tMapB').innerHTML = SVG.map; $('tMenuB').innerHTML = SVG.menu; $('tMapB').onclick = $('tQuest').onclick = () => { snd.start(); snd.card(.6); this.map(); }; $('tMenuB').onclick = () => { snd.start(); snd.card(.6); this.menu(); };
  }
  get C() { return CHAPTERS[Math.min(this.S.ch, 6)]; }
  get done() { return this.S.ch >= 7; }
  get rank() { return Math.max(1, 8 - this.S.ch); }
  keep() { const h = this.io.world.hero?.p; if (h && h.x < 150 && this.io.world.on) this.S.at = [+h.x.toFixed(1), +h.z.toFixed(1)]; this.io.save.put(); }
  get opened() { const C = this.C, L = this.done ? ['park', 'river', 'roof', 'hill', 'beach'] : [...(CHAPTERS[this.S.ch - 1]?.open || [])]; if (!this.done && (this.S.st >= 2 || !C.gate)) for (const a of C.open) if (!L.includes(a)) L.push(a); return L; }
  // the words at the top of the picture
  get quest() { const S = this.S, C = this.C; if (this.done) return ['冠軍', '隨時去球館，或在街上找人比賽']; const w = `第${CN[S.ch + 1]}章　${C.t}`; return [w, S.st <= 1 ? C.q1 || C.q2 : S.st === 2 ? C.q2 : `準備好了就去市民球館，對${TEAMS[C.rival].name}`]; }
  // for the banner on the title page
  ticket() { const S = this.S; return { top: this.done ? '第 1 名' : `現在第 ${this.rank} 名`, main: S.ch || S.st ? '繼續故事' : '小鎮故事', sub: this.done ? '到處都有人想找我們打球' : S.ch || S.st ? this.quest[0].replace('　', ' ') : '第一天報到', foe: this.done ? null : this.C.rival }; }

  // ---------- coming in ----------
  async enter() {
    const { show, load, snd } = this.io; show('load'); await load(); const W = this.io.world, S = this.S; W.view = null; if (W.us) W.leave(); await W.enter({ trio: S.trio, at: S.at, yaw: 0 }); show('town'); W.on = true; W.mode = 'walk'; W.cut = true; W.area = ''; snd.more(); this.refresh(); if (W.goal && S.st) { const h = W.hero.p; h.yaw = h.goal.face = W.hy = Math.atan2(W.goal[0] - h.x, W.goal[1] - h.z); W.rest(W.hero, h.yaw); W.flank(h.yaw); } clearInterval(this.bi); this.bi = setInterval(() => { if (!W.on || W.view || W.mode !== 'walk' || document.hidden) return; let ch = 0; for (const k of S.trio) if (this.sta(k) < 1) { S.sta[k] = Math.min(1, this.sta(k) + .015); ch = 1; } if (ch) this.breath(); }, 4000); if (S.st === 0) this.begin(); else if (this.io.growth.back?.length) { const n = this.io.growth.back.map(k => PLAYERS[k].name); this.io.growth.back = []; this.note('升級改了', `現在點數不夠全學，每個人要選路線。${n.join('、')}的點數已經全部還給她們，可以重新選。`); }
  }
  async begin() { const W = this.io.world, S = this.S; await new Promise(r => setTimeout(r, 700)); if (!W.on || S.st) return; if (!S.met) { S.met = 1; const T = TEAMS.gale, cap = T.cap && T.cap !== 'me' && HOME.includes(T.cap) ? T.cap : S.trio[2], g = S.trio.includes(cap) ? null : { id: 'cap', kind: 'talk', team: 'gale', keys: [cap], at: [W.hero.p.x, W.hero.p.z - 1.9], yaw: 0, d: 1, L: null }; if (g) { W.cast.set('cap', g); await W.wake(g); } const mate = S.trio.find((k, i) => i && k !== cap); await W.say(HELLO(PLAYERS.me.name).map(([k, ...r]) => [k === 'cap' ? cap : k === 'mate' ? mate : k, ...r]), g?.L ? g : null); if (g) W.send(g); } await W.say(this.cast3(this.C.start)); S.st = this.C.gate ? 1 : 2; this.keep(); this.refresh(); this.io.snd.stamp?.(4); }
  // lines written for the setter and the quick one are spoken by whoever is there
  cast3(L) { const T = this.S.trio, s = PLAYERS[T[2]].pos === '舉球' ? 2 : 1, sub = { setter: T[s], quick: T[3 - s] }; return L.map(([k, ...r]) => [sub[k] || k, ...r]); }
  resting(id) { const r = this.S.rest[id]; return r !== undefined && this.S.fights - r < REST; }
  won(id) { return this.S.n[id]?.w || 0; }

  // ---------- who is out today ----------
  refresh() {
    const W = this.io.world, S = this.S, C = this.C, O = this.opened, L = [], T = W.town; T.open(O); const add = g => L.push(g), inArea = (at) => { const a = AREAS.find(q => at[0] >= q.r[0] && at[0] < q.r[2] && at[1] >= q.r[1] && at[1] < q.r[3]); return !a || !['park', 'river', 'roof', 'hill', 'beach'].includes(a.id) || O.includes(a.id); };
    let goal = null; if (!this.done && S.st === 1 && C.gate) { const G = C.gate, t = TEAMS[G.team]; add({ id: 'gate', kind: 'foe', role: 'gate', team: G.team, keys: this.tri(G.team), at: G.at, yaw: G.yaw, row: G.row, court: G.court, goal: G.goal, icon: 'main', name: t.name }); goal = G.court === 'roof' ? OFFICE : G.at; if (G.court === 'roof' && W.hero?.p.x > 150) goal = G.at; }
    if (!this.done && S.st === 2) { const F = C.foe; add({ id: 'foe', kind: 'foe', role: 'foe', team: C.rival, keys: F.tri, at: F.at, yaw: F.yaw, court: C.court, goal: F.goal, icon: 'main', name: TEAMS[C.rival].name }); goal = F.at[0] > 150 && !(W.hero?.p.x > 150) ? OFFICE : F.at; }
    if (S.st >= 3 || this.done) goal = this.done ? null : W.hero?.p.x > 150 ? LIFT : HALL;
    const busy = !this.done && S.st === 1 ? C.gate?.team : null; for (const id of STREET) if (this.won(id) && id !== busy && !this.resting(id)) { const A = AGAIN[id], n = this.won(id) + (S.n[id].l || 0); add({ id, kind: 'foe', role: 'again', team: id, keys: this.tri(id), at: A.at, yaw: A.yaw, chase: A.chase, court: this.courtNear(A.at), goal: A.goals[n % A.goals.length], icon: A.chase ? 'chase' : 'foe', name: TEAMS[id].name }); }
    for (let i = 0; i < Math.min(S.ch, 7); i++) { const id = RIVALS[i]; if (this.resting(id) || !inArea(PROWL[id].at)) continue; const c = this.courtNear(PROWL[id].at), G = GOALS_OF[c], n = this.won(id) + (S.n[id]?.l || 0); if ((i + S.fights) % 3 === 2 && !this.done) continue; /* not all of them every day */ add({ id, kind: 'foe', role: 'again', team: id, keys: CHAPTERS[i].foe.tri, at: PROWL[id].at, yaw: PROWL[id].yaw, chase: i % 3 === 1, court: c, goal: G[n % G.length], icon: i % 3 === 1 ? 'chase' : 'foe', name: TEAMS[id].name }); }
    const c = Math.min(S.ch, 6); FRIENDS[c].forEach((f, i) => { const id = c + '-' + i; if (S.talk[id] || S.trio.includes(f.k) || !inArea(f.at) || S.st < 1) return; add({ id: 'f' + id, tid: id, kind: 'talk', role: 'friend', data: f, team: 'gale', keys: [f.k], at: f.at, yaw: f.yaw, icon: 'gift', name: PLAYERS[f.k].name }); });
    if (!S.work[c] && S.st >= 1 && !(S.st === 1 && C.gate?.team === 'st_work')) { const w = WORK[c]; add({ id: 'w' + c, kind: 'talk', role: 'work', data: w, team: w.team, keys: [w.k], at: [-28.6, -4.3], yaw: -20, icon: 'gift', name: PLAYERS[w.k].name }); }
    if (!this.done) INFO[c].forEach((q, i) => { if ((S.info[c] || []).includes(i) || !inArea(q.at) || S.st < 1) return; add({ id: 'i' + c + '-' + i, kind: 'item', role: 'info', data: q, i, at: q.at, icon: 'info', name: q.n }); });
    add({ id: 'cart', kind: 'door', role: 'cart', at: [-2.9, 20.6], r: 1.7, y: 2.9, icon: 'door', name: '咖啡車', verb: '點餐' }); add({ id: 'sleep', kind: 'door', role: 'sleep', at: [38, -7.0], r: 2.0, y: 2.9, icon: 'door', name: '宿舍' }); add({ id: 'hall', kind: 'door', role: 'hall', at: HALL, r: 2.6, y: 3.4, icon: S.st >= 3 && !this.done ? 'main' : 'door', name: '市民球館' }); if (O.includes('roof') || S.ch === 3 && S.st >= 1) { add({ id: 'lift', kind: 'door', role: 'lift', at: OFFICE, r: 2.2, y: 3.0, icon: S.ch === 3 && S.st < 3 ? 'main' : 'door', name: '搭電梯上天台' }); add({ id: 'liftB', kind: 'door', role: 'liftB', at: LIFT, r: 2.0, y: 2.9, icon: 'door', name: '搭電梯下樓' }); }
    if (goal && goal[0] < 150 && W.hero?.p.x > 150) goal = LIFT; W.people(L); W.goal = goal; this.banner(); T.table(this.table()); if (S.st >= 1 && !S.tip) this.teach();
  }
  tri(id) { const T = TEAMS[id]; return [T.six[1], T.six[0], T.six[3]]; }
  courtNear(at) { let b = 'plaza', bd = 1e9; for (const k in COURTS) { const c = COURTS[k], d = Math.hypot(c.x - at[0], c.z - at[1]); if (d < bd && (k !== 'roof' || at[0] > 150)) { bd = d; b = k; } } return b; }
  table() { const L = [...RIVALS].reverse(); L.splice(this.rank - 1, 0, 'gale'); return L.map(id => ({ n: TEAMS[id].name, us: id === 'gale' })); }
  // how much breath somebody has left, 0..1; it goes with her from one match to the next
  sta(k) { return this.S.sta?.[k] ?? 1; }
  spend(E) { const S = this.S; S.sta = S.sta || {}; for (const k in E || {}) if (HOME.includes(k)) S.sta[k] = Math.round(Math.max(.08, Math.min(this.sta(k), E[k] + .12)) * 100) / 100; this.breath(); }
  bar(k) { const v = this.sta(k), u = el('u', v < .25 ? 'lo' : v < .5 ? 'md' : ''), i = el('i', 'v'); i.style.width = Math.round(v * 100) + '%'; u.append(i); return u; }
  breath() { this.io.$('tSta').replaceChildren(...this.S.trio.map(k => { const s = el('span'); s.append(face(k), this.bar(k)); return s; })); }
  // a cup at the cart; a night at home
  async on_cart() { const { growth, snd } = this.io, S = this.S, c = 10, ok = growth.d.money >= c, full = S.trio.every(k => this.sta(k) > .97), v = await this.sheet('咖啡車', [[`三杯熱可可　${c} 萬`, full ? '大家都很有精神' : ok ? '三個人的體力都恢復一半' : `經費不夠，現在有 ${growth.d.money} 萬`, 'go', full || !ok ? 'big off' : 'big']], { x: '先不要' }); if (v !== 'go' || full || !ok) return; growth.d.money -= c; S.sta = S.sta || {}; for (const k of S.trio) S.sta[k] = Math.min(1, this.sta(k) + .5); snd.stamp?.(4); this.keep(); this.breath(); this.toast(['好喝！體力恢復了']); }
  async on_sleep() { const S = this.S, W = this.io.world, v = await this.sheet('宿舍', [['睡一覺', '全隊體力全滿，明天再出門', 'go', 'big']], { x: '還不想睡' }); if (v !== 'go') return; await this.io.wipe(() => { S.sta = {}; S.day = (S.day || 1) + 1; S.rest = {}; W.us.forEach((w, i) => { w.p.x = 38 + (i ? (i === 1 ? -.9 : .9) : 0); w.p.z = -4.6 + (i ? .8 : 0); W.rest(w, 0); }); W.trail = [[38, -4.6]]; W.cut = true; W.calm = 2; }); this.keep(); this.refresh(); this.news(`第 ${S.day} 天`); }
  banner() { this.breath(); const { $, growth } = this.io, [a, b] = this.quest, q = $('tQuest'), r = el('span', 'rk'); r.append(document.createTextNode(this.rank), el('small', '', '名')); const t = el('span'); t.append(el('small', 'ch', a), el('b', '', b)); q.replaceChildren(r, t); $('tMenuB').classList.toggle('new', growth.open() > 0); }

  // ---------- she stands in front of something ----------
  async act(g, touched) {
    if (this.busy) return; const W = this.io.world; if (W.mode !== 'walk') return; this.busy = true; try { await this['on_' + g.role](g, touched); } catch (e) { console.error(e); W.hush(); } finally { this.busy = false; }
  }
  saw() { this.io.snd.alert?.() ?? this.io.snd.stamp?.(3); navigator.vibrate?.([20, 30, 20]); }
  async on_gate(g) { const C = this.C, W = this.io.world, again = this.S.n[g.team]?.l && !this.won(g.team); this.io.snd.stamp?.(4); if (!again) await W.say(C.gate1, g, { stay: 1 }); else await W.say([[g.keys[0], '又來了？好，再打一場！', 'promise', 'grin', 'bold']], g, { stay: 1 }); await this.fight(g, { win: C.gate2, lose: C.gate3 }); }
  async on_foe(g) { const C = this.C, W = this.io.world; this.io.snd.stamp?.(4); await W.say(C.foe1, g, { stay: 1 }); await this.fight(g, { win: C.foe2, lose: C.foe3, story: 1 }); }
  async on_again(g, touched) { const W = this.io.world, A = AGAIN[g.team], [k, t] = A ? A.a : [g.keys[0], '又見面了。上次的球，我還記得。']; this.io.snd.stamp?.(3); await W.say([[k, t, 'call', 'grin', 'bold']], g, { stay: 1 }); await this.fight(g, A ? { win: [[A.w[0], A.w[1], 'offer', 'laugh', 'grin']], lose: [[A.l[0], A.l[1], 'offer', 'warm', 'shy']] } : { win: [[g.keys[0], '……比上次更重了。', 'short', 'smirk', 'grin']], lose: [[g.keys[0], '這次是我們的。', 'own', 'grin', 'bitter']] }, g.st !== 'run' && !touched ? 1 : g.st !== 'run'); }

  // ---------- the card before a street match ----------
  card(g, back) {
    const { $, snd, growth } = this.io, B = $('tCard'), G = GOALS[g.goal], T = TEAMS[g.team]; this.io.world.io.$('tBox').classList.add('hide'); return new Promise(res => {
      const draw = pick => {
        const top = el('div', 'kF'); top.style.setProperty('--f', T.col.main); top.append(el('h3', '', T.name), el('p', '', T.hint.replace(/。?$/, '。'))); const fs = el('div', 'kW'); for (const k of g.keys) { const c = el('span'); c.append(face(k), el('b', '', PLAYERS[k].name)); fs.append(c); } top.prepend(fs);
        const mid = el('div', 'kG'); mid.append(el('small', '', '這一場要做到'), el('b', '', G.n), el('small', 'lo', G.how + (G.T > 1 ? `對方先拿 ${G.T} 分就輸。` : '')));
        const us = el('div', 'kU'), row = el('div', 'kW'); this.S.trio.forEach((k, i) => { const b = el('button', pick === i ? 'on' : ''); b.append(face(k), el('b', '', PLAYERS[k].name), el('i', '', growth.at(k).lv + '級'), this.bar(k)); if (!i) b.classList.add('fix'); b.onclick = () => { if (!i) return; snd.tap(); draw(pick === i ? undefined : i); }; row.append(b); }); us.append(row); const parts = [top, mid, us];
        if (pick !== undefined) { const P = el('div', 'kP'); for (const k of HOME) if (!this.S.trio.includes(k)) { const b = el('button'); b.append(face(k), el('b', '', PLAYERS[k].name), el('i', '', growth.at(k).lv + '級')); b.onclick = () => { snd.card(.7); this.S.trio[pick] = k; this.swap = true; draw(); }; P.append(b); } parts.push(P); } else parts.push(el('p', 'kH', '點隊友的臉，可以換人上場。'));
        const r = el('div', 'kR'); if (back) { const b = el('button', 'go alt', '先不要'); b.onclick = () => { snd.tap(); res(0); }; r.append(b); } const o = el('button', 'go', '開打！'); o.onclick = () => { snd.go(); res(1); }; r.append(o); parts.push(r); B.replaceChildren(...parts);
      }; draw(); B.className = 'vsC'; snd.whoosh(.8); snd.boom?.(.5);
    }).then(v => { if (!v) B.classList.add('hide'); else B.classList.add('go_'); return v; });
  }
  async fight(g, words, back) {
    const { world: W, snd, street, wipe } = this.io, S = this.S; W.mode = 'foe'; W.ui(); const go = await this.card(g, back); if (this.swap) { this.swap = false; const h = W.hero.p; await W.trio(S.trio, null, h.yaw); W.cut = false; }
    if (!go) { W.hush(); W.calm = 4; g.st = 'back'; this.keep(); this.refresh(); return; }
    const pos = [W.hero.p.x, W.hero.p.z]; const L = [...W.us, ...g.L], us = this.line(S.trio, 'gale'), them = this.line(g.keys, g.team); const body = W.lend(L);
    const rec = S.n[g.team] = S.n[g.team] || { w: 0, l: 0 }, avg = S.trio.reduce((s, k) => s + this.io.growth.at(k).lv, 0) / 3, up = (.012 * (avg - 1) + .010 * S.ch + .012 * Math.min(6, rec.w)) * (g.role === 'gate' ? .6 : 1), u = up > .004 ? { pow: up, jump: up * .8, rec: up, spd: up * .8, n: null } : null;
    const r = await street(g.team, { town: W.town, court: g.court, goal: g.goal, us, them, up: u, sta: Object.fromEntries(HOME.map(k => [k, this.sta(k)])), body, level: this.io.save.d.lv, seed: (Date.now() ^ S.fights * 7919) >>> 0 }, won => this.pay(g, won, rec));
    this.spend(r.sta); if (!r.quit) { S.fights++; if (r.won) rec.w++; else rec.l++; } if (r.won) S.rest[g.team] = S.fights; const adv = !r.quit && (r.won || words.story) && (g.role === 'gate' || g.role === 'foe');
    this.io.$('tCard').classList.add('hide'); W.back(L); W.mode = 'talk'; W.place(g); { const y = Math.atan2(g.at[0] - pos[0], g.at[1] - pos[1]); W.us.forEach((w, i) => { const s = i === 1 ? -1 : 1, q = i ? { x: pos[0] + Math.cos(y) * s * .95 - Math.sin(y) * .5, z: pos[1] - Math.sin(y) * s * .95 - Math.cos(y) * .5 } : { x: pos[0], z: pos[1] }; if (i) W.town.clear(q); w.p.x = q.x; w.p.z = q.z; W.rest(w, y); }); W.trail = [[pos[0], pos[1]]]; } this.io.show('town'); if (r.quit) { W.hush(); W.calm = 4; } else { if (adv) { S.st = S.st === 1 ? 2 : 3; this.io.save.put(); } await W.say(r.won ? words.win : words.lose, g); }
    if (this.sta('me') < .35) this.toast(['大家累了，去咖啡車或宿舍休息一下']); W.calm = 3; if (adv) { this.refresh(); snd.fanfare?.(true); this.news(S.st === 2 && this.C.open.length ? AREAS.find(a => a.id === this.C.open.at(-1))?.n + '可以去了' : S.st === 3 ? '球館見' : ''); } else this.refresh(); this.keep();
  }
  // three names in the order the match wants them: who sets, who hits, and four who are not there
  line(L, team) { const s = L.find(k => PLAYERS[k].pos === '舉球') || [...L].sort((a, b) => PLAYERS[b].rec + PLAYERS[b].spd - PLAYERS[a].rec - PLAYERS[a].spd)[0], h = L.filter(k => k !== s), F = (team === 'gale' ? HOME : TEAMS[team].six).filter(k => !L.includes(k) && k !== TEAMS[team].libero); while (F.length < 3) F.push(TEAMS[team].libero); return [s, h[0], F[0], h[1], F[1], F[2]]; }
  // what it was worth
  pay(g, won, rec) { const S = this.S, m = { easy: 1, normal: 1.15, hard: 1.3 }[this.io.save.d.lv] || 1, base = (won ? 46 : 20) * m * (rec.w ? 1 : 1.35), got = {}; for (const k of S.trio) got[k] = base; const cash = won ? 20 + 5 * S.ch : 5, L = this.io.growth.give(got); this.io.growth.d.money += cash; const plus = won && !rec.w && g.role === 'gate' ? S.trio.filter(k => this.io.growth.extra(k)) : []; for (const k of S.trio) this.io.bond.add(k, won ? 3 : 2); this.io.save.put(); return { L, cash, plus }; }

  // ---------- friends, colleagues, clues ----------
  async talk2(g, d) { const W = this.io.world, { growth, bond } = this.io; await W.say(d.lines, g, { stay: 1 }); const i = await W.ask(d.q, d.a, g), A = d.a[i]; await W.say([A.say], g); const xp = {}; for (const k in A.xp || {}) xp[k === 'me' ? this.S.trio[0] : k] = A.xp[k]; if (A.us) for (const k of this.S.trio) xp[k] = A.us; const L = growth.give(xp); if (A.bond) for (const k in A.bond) bond.add(k, A.bond[k]); if (A.team) for (const k of HOME) bond.add(k, A.team); if (A.cash) growth.d.money += A.cash; this.toast([...L.map(q => `${PLAYERS[q.k].name} 經驗 +${q.n}${q.to.lv > q.from.lv ? `　升到 ${q.to.lv} 級！` : ''}`), ...(A.cash ? [`經費 +${A.cash} 萬`] : []), ...(A.bond || A.team ? ['默契變好了'] : [])]); this.io.snd.stamp?.(4); }
  async on_friend(g) { await this.talk2(g, g.data); this.S.talk[g.tid] = 1; this.keep(); setTimeout(() => this.refresh(), 60); g.icon = ''; g.shut = 1; }
  async on_work(g) { await this.talk2(g, g.data); this.S.work[Math.min(this.S.ch, 6)] = 1; this.keep(); this.refresh(); }
  async on_info(g) { const S = this.S, c = Math.min(S.ch, 6), L = S.info[c] = S.info[c] || []; if (!L.includes(g.i)) L.push(g.i); this.io.snd.card(.7); await this.note(g.data.n, g.data.t, `看穿${TEAMS[this.C.rival].name}　${L.length} / 3`); this.keep(); this.refresh(); }
  // a sheet of paper with something on it
  note(h, t, s) { const { $, snd } = this.io, W = this.io.world, B = $('tCard'); W.mode = 'note'; W.ui(); return new Promise(r => { const p = el('div', 'nt'); p.append(el('h3', '', h), el('p', '', t), ...(s ? [el('small', '', s)] : [])); const b = el('button', 'go', '知道了'); b.onclick = () => { snd.tap(); B.classList.add('hide'); W.mode = 'walk'; W.calm = 1; W.ui(); r(); }; p.append(b); B.replaceChildren(p); B.className = 'ntC'; }); }
  // the first steps: how to walk, and that the marks over people's heads mean something
  teach() { const { $ } = this.io, W = this.io.world, h = W.hero.p, x = h.x, z = h.z; let e = $('tHint'); if (!e) { e = el('div'); e.id = 'tHint'; e.innerHTML = '<svg viewBox="0 0 64 64" fill="none" stroke="#1b2a5c" stroke-width="3.500" stroke-linejoin="round"><circle cx="32" cy="24" r="19" fill="rgba(255,255,255,.55)" stroke="#fff"/><path d="M29 60c-7-6-13-13-11-16 2-2 6 1 8 4V25c0-5 7-5 7 0v12c6-2 17 1 17 8 0 6-2 10-4 15z" fill="#ffe2cf"/></svg><p></p>'; $('town').append(e); } e.lastChild.textContent = '左邊滑動走路，右邊滑動看四周'; e.classList.remove('hide'); clearInterval(this.tt); let n = 0; this.tt = setInterval(() => { if (!W.on || !W.hero) return; const d = Math.hypot(W.hero.p.x - x, W.hero.p.z - z); if (!n && d > 5) { n = 1; e.lastChild.textContent = '跟著黃色箭頭走，碰到人就能聊天或開打'; e.classList.add('two'); } if (n && ++n > 16 || W.mode !== 'walk') { clearInterval(this.tt); e.classList.add('hide'); if (n) { this.S.tip = 1; this.keep(); } } }, 400); }
  toast(L) { if (!L.length) return; const { $ } = this.io; let e = $('tToast'); if (!e) { e = el('div'); e.id = 'tToast'; $('town').append(e); } e.replaceChildren(...L.map(t => el('span', '', t))); e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); }
  news(t) { if (!t) return; const e = this.io.$('tPlace'); e.textContent = t; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); }

  // ---------- doors ----------
  sheet(h, L, o = {}) { const { $, snd } = this.io, W = this.io.world, B = $('tCard'); W.mode = 'note'; W.ui(); return new Promise(r => { const p = el('div', 'mn'); p.append(el('h3', '', h)); for (const [t, w, v, c] of L) { const b = el('button', c || ''); b.append(el('b', '', t), ...(w ? [el('small', '', w)] : [])); b.onclick = () => { snd.go(); end(v); }; p.append(b); } const x = el('button', 'x', o.x || '回鎮上'); const end = v => { B.classList.add('hide'); W.mode = 'walk'; W.calm = 1.2; W.ui(); r(v); }; x.onclick = () => { snd.tap(); end(); }; p.append(x); B.replaceChildren(p); B.className = 'mnC'; }); }
  async on_hall() {
    const S = this.S, C = this.C, T = TEAMS[C.rival], ready = this.done || S.st >= 3, n = (S.info[Math.min(S.ch, 6)] || []).length, A = this.done ? [['打一場', '找聯盟裡任何一隊', 'any', 'big']] : ready ? [[`名次賽　對${T.name}`, `贏了就是第 ${this.rank - 1} 名　看穿 ${n} / 3`, 'go', 'big']] : [['名次賽', S.st <= 1 ? '先照上面的目標做' : `先去見見${T.name}`, 'no', 'big off']];
    const v = await this.sheet('市民球館', [...A, ['練球', '發球、接扣球、托球。練得好有經驗', 'dr'], ['排先發', '決定哪六個人先上場', 'six']]); if (v === 'no') return this.on_hall(); if (v === 'six') { this.keep(); return this.io.six(() => this.resume()); } if (v === 'any') { this.keep(); this.leave(); return this.io.pick(); }
    if (v === 'dr') { const k = await this.sheet('練球', Object.keys(DRILLS).map(k => [DRILLS[k].n, DRILLS[k].how.split('\n')[0], k])); if (!k) return; this.keep(); const L = this.away(); await this.io.drill(k); this.io.world.back(L); this.resume(); return; }
    if (v === 'go') return this.official();
  }
  // steps out of the town for a while: the picture, the people and the lens belong to something else
  away() { const W = this.io.world; const L = [...W.us]; for (const g of [...W.cast.values()]) W.send(g); W.lend(L); return L; }
  resume() { const W = this.io.world; W.on = true; W.mode = 'walk'; W.cut = true; W.calm = 1.5; this.io.show('town'); W.ui(); this.refresh(); }
  leave() { const W = this.io.world; if (W.on) this.keep(); W.leave(); }
  // the real thing, six against six
  async official() {
    const S = this.S, C = this.C, W = this.io.world, { film, league } = this.io; this.keep(); S.at = [10, -2.6]; const L = this.away(); if (S.ch === 0 && !S.op) { S.op = 1; await film('open'); } const r = await league(C.rival, { saga: 1, final: C.final, scout: (S.info[S.ch] || []).length, rank: this.rank, sta: Object.fromEntries(HOME.map(k => [k, this.sta(k)])) }); this.spend(r.sta); let after = null; if (r.quit) { W.back(L); W.hero.p.x = 10; W.hero.p.z = -2.6; return this.resume(); }
    if (r.won) { const c = S.ch; S.ch++; S.st = S.ch >= 7 ? 9 : 0; S.lost = 0; this.io.save.put(); await film(C.film); after = CHAPTERS[c].win; } else { S.lost++; this.io.save.put(); after = C.lose; }
    W.back(L); W.us.forEach((w, i) => { w.p.x = 10 + (i ? i === 1 ? -.9 : .9 : 0); w.p.z = -2.6 + (i ? .9 : 0); W.rest(w, 0); }); W.trail = [[10, -2.6]]; this.resume(); W.mode = 'talk';
    if (r.won) { const cap = TEAMS[C.rival].cap, g = { id: 'cap', kind: 'talk', team: C.rival, keys: [cap], at: [10, -4.6], yaw: 0 }; g.d = 1; W.cast.set('cap', g); g.L = null; await W.wake(g); W.mode = 'talk'; if (g.L) await W.say(after, g); W.send(g); this.news(`第 ${this.rank} 名！`); this.io.snd.fanfare?.(true); this.refresh(); if (this.done) await W.say(this.cast3(AFTER)); else await this.begin(); } else { await W.say(this.cast3(after)); this.refresh(); }
  }
  async lift(to, yaw) { const W = this.io.world; this.io.snd.go?.(); await this.io.wipe(() => { W.us.forEach((w, i) => { w.p.x = to[0] + (i ? i === 1 ? -.8 : .8 : 0); w.p.z = to[1] + (i ? -.2 : .8); W.rest(w, yaw); }); W.trail = [[to[0], to[1]]]; W.cut = true; W.calm = 1.5; W.area = ''; }); this.refresh(); }
  on_lift() { return this.lift([LIFT[0], LIFT[1] + .4], 0); }
  on_liftB() { return this.lift([OFFICE[0], OFFICE[1] + 1.2], 0); }

  // ---------- the book in her pocket ----------
  async menu() {
    const { save, growth, snd } = this.io, W = this.io.world; if (W.mode !== 'walk') return; const n = growth.open(), LV = { easy: '輕鬆', normal: '普通', hard: '地獄' }; const v = await this.sheet('隊伍手冊', [['更衣室', n ? `有 ${n} 個人可以升級` : '看看大家學了什麼', 'up', n ? 'new' : ''], ['排先發', '決定哪六個人先上場', 'six'], ['圖鑑', '貼紙、照片和看過的故事', 'album'], [`難度：${LV[save.d.lv]}`, '點一下就換', 'lv'], [`聲音：${save.d.snd ? '開' : '關'}`, '', 'snd'], ['回標題畫面', '走到哪裡都會記住', 'home']], { x: '關上' });
    if (v === 'up') { this.keep(); return this.io.locker(() => this.resume()); } if (v === 'six') { this.keep(); return this.io.six(() => this.resume()); } if (v === 'album') { this.keep(); return this.io.album(() => this.resume()); } if (v === 'lv') { const L = ['easy', 'normal', 'hard']; save.d.lv = L[(L.indexOf(save.d.lv) + 1) % 3]; save.put(); return this.menu(); } if (v === 'snd') { this.io.sound(); return this.menu(); } if (v === 'home') { this.leave(); this.io.home(); }
  }
  map() {
    const { $, snd } = this.io, W = this.io.world, B = $('tMap'); if (W.mode !== 'walk' || W.hero.p.x > 150) { if (W.mode === 'walk') this.toast(['在天台上，先搭電梯下樓']); return; } W.mode = 'note'; W.ui(); const O = this.opened, sx = x => (x + 84) * 2, sz = z => (z + 48) * 2, col = { hill: '#e7b48f', work: '#c9d6e4', hall: '#7fcbd8', homes: '#f6d9a8', shops: '#ff9c7c', plaza: '#ffe08a', park: '#93d07f', river: '#8fd6a0', beach: '#f9e2a6' };
    const NS = 'http://www.w3.org/2000/svg', S = document.createElementNS(NS, 'svg'), add = (t, a, x) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (x !== undefined) e.textContent = x; S.append(e); return e; }; S.setAttribute('viewBox', '0 0 334 290'); add('rect', { x: -10, y: -10, width: 354, height: 310, fill: '#bfe6b0' }); add('path', { d: `M${sx(83)} -10V300H344V-10Z`, fill: '#6cc6e0' }); add('rect', { x: -10, y: sz(90), width: 354, height: 40, fill: '#6cc6e0' }); add('rect', { x: 0, y: sz(-4), width: sx(54), height: 16, fill: '#aeb8c6' }); add('rect', { x: sx(31), y: sz(0), width: 20, height: sz(56) - sz(0), fill: '#aeb8c6' });
    const go = async a => { if (this.wp) return; this.wp = 1; snd.go(); end(); const at = a.id === 'work' ? [-31.5, -3.4] : a.at; await this.io.wipe(() => { W.us.forEach((w, i) => { const q = { x: at[0] + (i ? i === 1 ? -.9 : .9 : 0), z: at[1] + (i ? .9 : 0) }; W.town.clear(q); w.p.x = q.x; w.p.z = q.z; W.rest(w, 0); }); W.trail = [[at[0], at[1]]]; W.cut = true; W.calm = 2.5; W.area = ''; }); this.wp = 0; this.keep(); };
    for (const a of AREAS) { if (a.id === 'roof') continue; const lock = ['park', 'river', 'hill', 'beach'].includes(a.id) && !O.includes(a.id), x = sx(a.r[0]), y = sz(Math.max(-46, a.id === 'hall' || a.id === 'work' ? -34 : a.r[1])), w = sx(a.r[2]) - x, h = sz(Math.min(90, a.r[3])) - y, G = document.createElementNS(NS, 'g'); G.setAttribute('class', 'ar' + (lock ? ' lock' : '')); const r = document.createElementNS(NS, 'rect'); for (const [k, v] of Object.entries({ x: x + 2, y: y + 2, width: w - 4, height: h - 4, rx: 9, fill: lock ? '#c3ccd0' : col[a.id] })) r.setAttribute(k, v); const t = document.createElementNS(NS, 'text'); t.setAttribute('x', x + w / 2); t.setAttribute('y', y + h / 2 + 5); t.textContent = a.n; if (w < 52) { t.setAttribute('class', 'v'); t.setAttribute('x', x + w / 2); t.setAttribute('y', y + h / 2); } G.append(r, t); if (!lock) G.addEventListener('click', () => go(a)); else G.addEventListener('click', () => { snd.tick?.('b'); this.toast(['這裡還過不去']); }); S.append(G); }
    const h = W.hero.p, g = W.goal; if (g && g[0] < 150) { add('circle', { cx: sx(g[0]), cy: sz(g[1]), r: 9, class: 'gl' }); add('text', { x: sx(g[0]), y: sz(g[1]) + 5.5, class: 'gt' }, '！'); } add('circle', { cx: sx(h.x), cy: sz(h.z), r: 7, class: 'me' });
    const end = () => { B.classList.add('hide'); W.mode = 'walk'; W.ui(); }, x = el('button', 'back', '關上'), hd = el('div', 'hd'); hd.append(x, el('h2', '', '小鎮地圖')); x.onclick = () => { snd.tap(); end(); }; const q = el('p', 'mq'); q.append(el('b', '', this.quest[0]), document.createTextNode(this.quest[1])); const tb = el('div', 'mt'); this.table().forEach((q, i) => { const r = el('span', q.us ? 'us' : ''); r.append(el('i', '', i + 1), document.createTextNode(q.n)); tb.append(r); }); B.replaceChildren(hd, q, S, el('p', 'mh', '點一個地方，就直接過去。'), tb); B.classList.remove('hide');
  }
}
// what a street match was worth, on the page after it
export function streetPage(R, g, won, W, next) {
  const el_ = (t, c, x) => { const e = el(t, c, x); R.append(e); return e; }; R.replaceChildren(); R.classList.add('town_'); el_('h1', '', won ? '達成！' : '差一點！'); el_('div', 'big', `${g.m.score[0]} : ${g.m.score[1]}`); el_('p', '', `${g.st.G.n}　${g.st.got} / ${g.st.G.need}`); if (W.plus.length) { const q = el_('div', 'pls'); q.append(...W.plus.map(k => face(k)), el('b', '', '每人多 1 點可以學')); } R.append(gainRow(W.L, W.cash)); const r = el('div', 'row'), b = el('button', 'go', '回鎮上'); b.onclick = next; r.append(b); R.append(r);
}
