// How the team grows from match to match: experience and levels, three routes for every player, and the rooms of the club.
import {MAX_RANK} from './match-level.js';
import { PLAYERS } from './config.js';

export const HOME = ['ace', 'setter', 'quick', 'lefty', 'elegant', 'tower', 'libero', 'xia', 'han', 'tang'];
export const ABILITY = { pow: ['力量', '扣球更重'], jump: ['彈跳', '跳得更高，打點更高'], rec: ['接球', '接得更穩'], spd: ['速度', '跑得更快，救得更遠'], sta: ['體力', '跳得久也不會喘'] };
// the order in which each of them builds herself up
export const ROUTE = {
  ace: 'pow jump sta pow rec jump', setter: 'spd rec sta spd pow rec', quick: 'jump spd sta jump rec spd', lefty: 'pow jump sta spd pow jump', elegant: 'rec pow sta jump rec pow',
  tower: 'jump pow sta jump rec pow', libero: 'rec spd sta jump spd rec', xia: 'rec spd sta jump rec spd', han: 'jump pow sta jump rec pow', tang: 'spd pow sta rec spd pow',
};
// one command nobody else has. when: in which situation the word stands beside the button; lane: what the ball does
export const COMMAND = {
  ace:     { n: '轟開攔網', when: 'hit', lane: 'blast', t: '迎著攔網的手硬打，把手轟開。前面沒有手的時候，她們反而好接。', up: '轟開的機會更大' },
  elegant: { n: '小斜線', when: 'hit', lane: 'sharp', t: '貼著網切進前場的邊角，後排來不及上來。', up: '切得更準，不容易出界' },
  lefty:   { n: '拐彎球', when: 'hit', lane: 'bend', t: '球從攔網的手旁邊繞過去。', up: '更常繞過攔網' },
  tang:    { n: '假扣真吊', when: 'hit', lane: 'fake', t: '手揮到一半收住，球軟軟掉在中間。用多了會被看穿。', up: '她們晚更久才反應過來' },
  xia:     { n: '急墜飄球', when: 'serve', lane: 'sink', t: '發過去的球突然往下掉，很難接好。', up: '掉得更急' },
  setter:  { n: '二次進攻', when: 'set', lane: 'dump', t: '裝作要托球，直接點到對面。', up: '點得更刁' },
  quick:   { n: '空中等球', when: 'set', lane: 'zero', t: '球還沒托，她已經在空中。一傳要到位才打得出來。', up: '一傳差一點也打得出來' },
  tower:   { n: '封頂', when: 'block', lane: 'lid', t: '整個人壓過網，把球蓋回去。沒蓋到的話，後面會少一個人接。', up: '手伸得更遠' },
  han:     { n: '雙手封死', when: 'block', lane: 'lid', t: '兩隻手張到最大，前面沒有路。沒蓋到的話，後面會少一個人接。', up: '手伸得更遠' },
  libero:  { n: '飛身撲救', when: 'recv', lane: 'fly', t: '整個人飛出去，救得到別人救不到的球。接起來會高一點、亂一點。', up: '撲得更遠' },
};
// fixed partners. Both of them have to learn it.
export const PARTNER = { ace: 'setter', setter: 'ace', libero: 'quick', quick: 'libero', tower: 'han', han: 'tower', tang: 'elegant', elegant: 'tang', xia: 'lefty', lefty: 'xia' };
export const DUO = {
  'ace+setter': { n: '第一球', t: '球一離開林曜晴的手，陳颯就到了。', c: '#ff5436' },
  'libero+quick': { n: '貼地起飛', t: '丁鈴貼著地板救起來，方小羽從她頭上飛出去。', c: '#ffc832' },
  'han+tower': { n: '雙塔', t: '兩個人一起起跳，對面分不出是誰要打。', c: '#5fd0c0' },
  'elegant+tang': { n: '甜蜜圈套', t: '唐果先跳，全場都看她，球在蘇曼手上。', c: '#ff7fa8' },
  'lefty+xia': { n: '海風左旋', t: '夏以安從後面衝上來，葉知夏用左手收尾。', c: '#38b6e8' },
};
export const HELPS = new Set(['setter', 'libero', 'tang']); // the half of a pair who does not hit
export const duoOf = k => DUO[[k, PARTNER[k]].sort().join('+')];
// what has to be paid for a step
const COST = { move: [1, 1, 1, 1, 2], pair: [1, 2, 2] };
export function route(k, r) { // r: body, move, pair. Every step: id, name, words, cost
  const p = PLAYERS[k], c = COMMAND[k], d = duoOf(k), q = PLAYERS[PARTNER[k]]?.name || '';
  if (r === 'body') return ROUTE[k].split(' ').map((s, i, L) => ({ id: 'b' + i, s, n: ABILITY[s][0], t: ABILITY[s][1], v: i === L.length - 1 ? .08 : .05, cost: 1 }));
  if (r === 'move') return [
    { id: 'feel', n: '手感', t: '她碰球時，剛剛好的時間變長。' }, { id: 'cmd', n: c.n, t: c.t, big: 1 }, { id: 'gas', n: '集氣', t: '她碰到球，一球入魂集得更快。' }, { id: 'cmd2', n: c.n + '・精', t: c.up + '。' }, { id: 'art', n: p.sp, t: `專屬必殺技。${p.tip}。`, big: 1 },
  ].map((s, i) => ({ ...s, cost: COST.move[i] }));
  return [{ id: 'near', n: '默契', t: `${q}也在場上的時候，兩個人的能力都會變好。` }, { id: 'duo', n: d.n, t: `合體技。${d.t}要${q}也學會才能用。`, big: 1 }, { id: 'duo2', n: d.n + '・極', t: '合體技只要一半的氣。' }].map((s, i) => ({ ...s, cost: COST.pair[i] }));
}
export const ROUTES = { body: '能力', move: '招式', pair: '搭檔' };
const START = {}; // the captain brings hers along
// All the steps of one player cost 17. At the top she has 12 points, and at most 3 more from beating new teams in the town: nobody can learn everything, so everybody becomes somebody.
export const TOP = MAX_RANK, PLUS = 3, TREE_CAP=12;
export const need = lv => lv<12?60+28*lv:Math.min(1140,580+6*(lv-12)); // experience from level lv to the next

export const ROOMS = {
  gym:    { n: '重訓室', t: ['練完就回家', '經驗多 15%', '經驗多 30%', '經驗多 50%'], v: [0, .15, .30, .50] },
  film:   { n: '影片室', t: ['只能看臨場反應', '有時看得出她要打哪邊', '常常看得出她要打哪邊', '幾乎都看得出她要打哪邊'], v: [0, .35, .60, .85] },
  lounge: { n: '休息室', t: ['偶爾有人留下來聊天', '隊友事件變多', '隊友事件更多，聊得更深', '每次比賽完幾乎都有事'], v: [.30, .50, .70, .90] },
};
// One percentage point less spent on movement per additional level.
// Report the same figure in the player book and in the match snapshot.
export const savingAt=lv=>Math.min(TREE_CAP-1,Math.max(0,Math.floor(lv)-1));
export const PRICE = [150, 350, 700];

// the others train as well: a little stronger every season, never as much as somebody who has learned everything
export const foeGrowth = (season = 0) => { const s = Math.min(5, Math.max(0, season)); return s ? { pow: .014 * s, jump: .012 * s, rec: .014 * s, spd: .012 * s, n: null } : null; };

// a new career starts from nothing
export class Growth {
  wipe() { Object.assign(this.d, { xp: {}, got: {}, room: { gym: 0, film: 0, lounge: 0 }, money: 0, ev: {}, plus: {} }); this.save.put(); }
  constructor(save) { this.save = save; const d = save.d; if (!d.rpg || typeof d.rpg !== 'object') d.rpg = {}; const R = this.d = d.rpg; R.xp = R.xp || {}; R.got = R.got || {}; R.room = { gym: 0, film: 0, lounge: 0, ...R.room }; R.money = R.money || 0; R.ev = R.ev || {}; R.plus = R.plus || {}; this.back = []; }
  // after a team has been joined
  check() { const R = this.d; this.back = HOME.filter(k => this.points(k) < 0); for (const k of this.back) delete R.got[k]; if (this.back.length) this.save.put(); } // whoever learned more than there is to learn now gets all her points back
  // level, how far into it, and how much it takes
  at(k, xp = this.d.xp[k] || 0) { let lv = 1; while (lv < TOP && xp >= need(lv)) { xp -= need(lv); lv++; } return { lv, xp: lv >= TOP ? 0 : xp, need: need(lv), top: lv >= TOP }; }
  has(k, id) { return (START[k] || []).includes(id) || (this.d.got[k] || []).includes(id); }
  spent(k) { const all = ['body', 'move', 'pair'].flatMap(r => route(k, r)); return (this.d.got[k] || []).reduce((s, id) => s + (all.find(q => q.id === id)?.cost || 0), 0); }
  points(k) { return Math.min(TREE_CAP,this.at(k).lv) + (this.d.plus[k] || 0) - this.spent(k); }
  // one point more, from a win that taught her something; answers whether there was room for it
  extra(k) { if (!HOME.includes(k) || (this.d.plus[k] || 0) >= PLUS) return false; this.d.plus[k] = (this.d.plus[k] || 0) + 1; this.save.put(); return true; }
  // everything back to the start, all points in her hand again
  again(k) { if (!(this.d.got[k] || []).length) return false; delete this.d.got[k]; this.save.put(); return true; }
  // which step of a route comes next (its index), or -1
  next(k, r) { return route(k, r).findIndex(s => !this.has(k, s.id)); }
  can(k, r, i) { const s = route(k, r)[i]; return !!s && this.next(k, r) === i && this.points(k) >= s.cost; }
  learn(k, r, i) { if (!this.can(k, r, i)) return null; const s = route(k, r)[i]; (this.d.got[k] = this.d.got[k] || []).push(s.id); this.save.put(); return s; }
  duo(k) { return this.has(k, 'duo') && this.has(PARTNER[k], 'duo'); }
  open() { return HOME.reduce((n, k) => n + (['body', 'move', 'pair'].some(r => this.can(k, r, this.next(k, r))) ? 1 : 0), 0); } // how many of them have something to learn
  get lounge() { return ROOMS.lounge.v[this.d.room.lounge]; }
  // {k: n} -> what it did: [{k, n, from, to}]
  give(L) { const f = 1 + ROOMS.gym.v[this.d.room.gym], out = []; for (const k in L) { const n = Math.round(L[k] * f); if (!(n > 0) || !HOME.includes(k)) continue; const from = this.at(k); this.d.xp[k] = (this.d.xp[k] || 0) + n; out.push({ k, n, from, to: this.at(k) }); } this.save.put(); return out; }
  build(id) { const l = this.d.room[id], c = PRICE[l]; if (c === undefined || this.d.money < c) return false; this.d.money -= c; this.d.room[id] = l + 1; this.save.put(); return true; }
  // what the match has to know
  up() {
    const U = {}; for (const k of HOME) { const o = { pow: 0, jump: 0, rec: 0, spd: 0, sta: 0, saving:savingAt(this.at(k).lv), n: {} }; for (const s of route(k, 'body')) if (this.has(k, s.id)) o[s.s] += s.v; for (const r of ['move', 'pair']) for (const s of route(k, r)) if (this.has(k, s.id)) o.n[s.id] = 1; U[k] = o; } U.film = ROOMS.film.v[this.d.room.film]; return U;
  }
}
