// The player's own player: who she is, what she looks like, which team she signed for, and how the rest of the game gets to know her.
// The team she joins becomes "our" team: everything that is kept per team changes places with the first team, so the match, the story and the menus do not have to know.
import { TEAMS, PLAYERS, SP_COL, ART, BYTEAM, WAS, was } from './config.js';
import { LOOKS } from './looks.js';
import { OWN, MINE, PAIRS, SIGN } from './own.js';
import { cast } from './misstep-style.js';
import { responseCount } from './acknowledge.js';
import { SIGNATURE } from './film.js';
import { HOME, ROUTE, COMMAND, PARTNER, DUO, HELPS } from './growth.js';
import { ALL } from './squad.js';
import { STORIES, EVENTS } from './stories.js';
import { FRIENDS, CHAPTERS, INFO, GALE, GALE_INFO } from './saga.js';

// ---------- what one can choose ----------
export const SKINS = ['#fdeae2', '#fde3d3', '#fbdcc8', '#f9d1b7', '#f3c8a2', '#e8b894', '#d9a07a', '#bd8058'];
// base, tips, light, strand
export const HAIRS = [['#1a191f', '#2b2b38', '#8c8ca6'], ['#222738', '#313d5a', '#8ea0c8'], ['#38241f', '#5c392e', '#b98f78'], ['#5a3c2e', '#8a6248', '#d8b491'], ['#85563a', '#b9855c', '#f0cfa8'], ['#75412c', '#a26542', '#f3b87e'], ['#8a6a44', '#c9a56c', '#f8e4b0'], ['#592935', '#a14c5d', '#e9958f'], ['#c06a86', '#f0a0b8', '#ffdbe6'], ['#383046', '#5a4e72', '#bbacda'], ['#2a4a66', '#4f86a8', '#c4e6f6'], ['#1f4a44', '#3f8f7c', '#b0eccc'], ['#868c98', '#b8bec8', '#f6f8fc'], ['#8a2a22', '#d0502e', '#ffb08a']];
export const EYES = [['#3a2116', '#9a5a2c', '#ffca78'], ['#241a30', '#6a4a72', '#d3a8d8'], ['#142450', '#3d6fc8', '#9fe0ff'], ['#17392a', '#3f9068', '#b6f0c4'], ['#0f3a46', '#2f97ac', '#b0f2f6'], ['#5a2c06', '#d8952a', '#fff0a4'], ['#4a0c14', '#b8283a', '#ff9c94'], ['#2a1450', '#7d4bd8', '#e3b8ff'], ['#26303e', '#6a7f9c', '#c9dcf2'], ['#48182e', '#b84c78', '#ffbcd2']];
export const BANDS = ['#ff5436', '#ffc832', '#2fc0cf', '#62c06a', '#a98bf5', '#ff7fa8', '#ffffff', '#1b2a5c'];
// whose hair and whose face: [key of a player who wears it, a name for it]
export const STYLES = [['quick', '短髮'], ['setter', '鮑伯頭'], ['ace', '馬尾'], ['i_libero', '小馬尾'], ['tang', '側馬尾'], ['xia', '半丸子頭'], ['b_libero', '雙丸子'], ['b_cannon', '雙馬尾'], ['han', '長辮子'], ['c_violet', '武士髻'], ['b_wave', '長捲髮'], ['elegant', '黑長直'], ['i_violet', '公主頭'], ['i_wave', '波浪短髮'], ['b_wall', '俐落短髮'], ['lefty', '鬆軟短髮'], ['c_shadow', '齊瀏海'], ['c_queen', '女王捲'], ['p_leaf', '清爽短髮'], ['f_prism', '柔順長髮'], ['r_click', '活力短髮'], ['t_rill', '微捲長髮'], ['f_arc', '蓬鬆短髮'], ['p_ridge', '高馬尾']];
export const FACES = [['ace', '直率'], ['setter', '聰明'], ['quick', '活潑'], ['elegant', '優雅'], ['tower', '沉穩'], ['libero', '可愛'], ['b_spark', '俏皮'], ['c_queen', '氣勢'], ['xia', '開朗'], ['c_shadow', '冷靜'], ['b_wave', '溫柔'], ['r_brass', '帥氣']];
// Keep the indices of the original 12/24 entries. Additional design references
// come from every club. Array order remains stable when the player swaps teams.
const library='setter ace quick lefty elegant tower libero xia han tang i_goggle i_cannon i_wall i_violet i_wave i_giant i_libero b_shadow b_wave b_spark b_violet b_cannon b_wall b_libero c_shadow c_queen c_giant c_goggle c_violet c_spark c_libero t_chart t_wake t_reef t_sail t_rill t_bank t_pearl r_tempo r_brass r_sync r_echo r_swing r_bass r_click p_stem p_ridge p_ash p_peak p_leaf p_grove p_moss f_lens f_dawn f_arc f_glint f_prism f_halo f_lux'.split(' ');
for(const key of library){
  const ref=[key,PLAYERS[key].name];
  if(!FACES.some(([id])=>id===key))FACES.push(ref);
  if(!STYLES.some(([id])=>LOOKS[id].style===LOOKS[key].style))STYLES.push(ref);
}

const zones={eyes:['eye','eyeH','iris','tilt','gap','eyeY','lid','arc'],
  brows:['arch','brow','stroke','tail','peak'],nose:['nose'],mouth:['mw','my','lip','crook']};
export function features(me){
  const q={...LOOKS[(FACES[me.face]||FACES[0])[0]].shape,mark:[0,1.575,0,0]};
  for(const [id,keys] of Object.entries(zones)){
    const a=me.parts?.[id];
    if(!Array.isArray(a)||!Number.isInteger(a[0])||!FACES[a[0]]||!Number.isInteger(a[1])||a[1]<1||a[1]>100)continue;
    const from=LOOKS[FACES[a[0]][0]].shape,t=a[1]*.01;
    const base=Number.isInteger(a[2])&&FACES[a[2]]?LOOKS[FACES[a[2]][0]].shape:q;
    for(const key of keys)q[key]=t===1?from[key]:(1-t)*base[key]+t*from[key];
  }
  return q;
}
export const SPOTS = {
  W: { n: '主攻', t: '從左邊用力扣，也要接球。最常拿到球的人。', i: 1, s: [.74, .76, .74, .66, .52, .70], sp: '破空一擊', tip: '用盡全身力氣的一球', art: 'break', like: 'ace' },
  M: { n: '快攻', t: '在中間打最快的球，還要攔網。', i: 2, s: [.70, .84, .78, .44, .72, .52], sp: '瞬影快攻', tip: '一眨眼就落地了', art: 'flash', like: 'quick' },
  O: { n: '舉對', t: '從右邊進攻，也能從後排跳起來打。', i: 3, s: [.78, .78, .72, .50, .60, .76], sp: '迴旋魔彈', tip: '繞過攔網的彎球', art: 'curve', like: 'lefty' },
  S: { n: '舉球', t: '決定每一球給誰，也能直接點過網。', i: 0, s: [.50, .64, .78, .62, .48, .66], sp: '障眼強襲', tip: '所有人都以為妳要托球', art: 'trick', like: 'setter' },
};
export const NATURES = [['ace', '熱血', '得分會大吼'], ['elegant', '優雅', '得分也很從容'], ['quick', '活潑', '一直跳來跳去'], ['tower', '冷靜', '點點頭就好'], ['tang', '愛鬧', '喜歡逗大家笑'], ['han', '穩重', '話少，但很可靠'], ['xia', '開朗', '跟誰都能擊掌'], ['c_queen', '霸氣', '眼神就能贏']];
// what one reads about a team before signing
export const CLUBS = {
  gale: ['進攻最多變的老球隊', '去年最後一名。人多，要輪流上場。', 2], iron: ['攔網像牆一樣高', '大家話不多，但是很照顧新人。', 3], bolt: ['快攻快到看不見', '送貨送到一半也會練跑。', 3], tide: ['救球和後排反擊', '在港口上班，每天看潮水。', 3],
  beat: ['快慢交錯的節奏', '練球的時候，喇叭一定要開。', 4], pine: ['高打和直線', '從山上下來，力氣特別大。', 4], flare: ['發球全聯盟最準', '公司做燈的，球館也是她們照亮的。', 4], crown: ['三連霸的王者', '想在這裡先發，要贏過很多人。', 5],
};
const FAMILY = '林陳黃張李王吳蔡楊許鄭謝郭洪邱曾廖賴周徐蘇葉莊江何蕭羅高潘簡朱鍾彭游詹胡施沈余趙盧梁顏柯翁魏孫戴方宋杜侯曹溫薛丁馬蔣唐石紀范', GIVEN = ['小晴', '以安', '語彤', '宥希', '子晴', '沐恩', '心妍', '若彤', '可昕', '予安', '天晴', '小夏', '星羽', '千尋', '小滿', '海音', '向陽', '初夏', '子悅', '芷晴'];
export const randomName = () => FAMILY[Math.random() * FAMILY.length | 0] + GIVEN[Math.random() * GIVEN.length | 0];
const any = L => L[Math.random() * L.length | 0];
export const fresh = () => ({ name: randomName(), no: 1 + Math.random() * 20 | 0, skin: 2, hair: 2, eye: 0, style: 2, face: 2, band: 0, h: 174, build: 1, spot: 'W', nature: 0 });
export const dice = me => ({ ...me, name: randomName(), skin: Math.random() * 6 | 0, hair: Math.random() * HAIRS.length | 0, eye: Math.random() * EYES.length | 0, style: Math.random() * STYLES.length | 0, face: Math.random() * FACES.length | 0, band: Math.random() * BANDS.length | 0, h: 162 + Math.random() * 26 | 0, build: Math.random() * 3 | 0 });

// writes her into the tables of players and looks; nothing about any team yet
export function dressLook(me) {
  const H=HAIRS[me.hair]||HAIRS[0],st=(STYLES[me.style]||STYLES[0])[0],hs=LOOKS[st].hair;
  LOOKS.me = { style: LOOKS[st].style, chestDepth: .028, sculpt: me.sculpt, skin: SKINS[me.skin], hair: [...H, BANDS[me.band], ...(hs[4] ? [H[1]] : [])], root: [.25, 1], eye: EYES[me.eye], shape: features(me), line: .02, build: [-.25, .10, .55][me.build] };
  SP_COL.me = BANDS[me.band] === '#ffffff' || BANDS[me.band] === '#1b2a5c' ? '#ff5436' : BANDS[me.band];
}
export function dress(me) {
  const S = SPOTS[me.spot] || SPOTS.W, [pow, jump, spd, rec, blk, srv] = S.s, dh = (me.h - 174) / 100;
  PLAYERS.me = { m: 'me', name: me.name, no: me.no, age: 23, h: me.h / 100, pos: S.n, pow: pow + [-.03, 0, .04][me.build], jump: jump - dh * .15, spd: spd - dh * .35 + [.03, 0, -.02][me.build], rec: rec - dh * .10, blk: Math.min(.95, blk + dh * .9), srv, sp: S.sp, tip: S.tip, ...(me.spot === 'O' ? { lefty: true } : {}) };
  dressLook(me);ART.me=S.art;applyPersona(me);
}

// Saved keys come from the original cast. Keep an old career's character
// choice as the fallback, independent of a newly selected recording.
export const voices=cast.filter(k=>k!=='me');
export const motions=voices.filter(k=>SIGNATURE[k]&&MINE[k]);
export const naturalKey=me=>(NATURES[me.nature]||NATURES[0])[0];
export const motionKey=me=>motions.includes(me.motion)?me.motion:naturalKey(me);
export const voiceKey=me=>voices.includes(me.voice)?me.voice:naturalKey(me);

export function applyPersona(me){
  const d=motionKey(me);
  PLAYERS.me.motion=d;
  PLAYERS.me.voice=voiceKey(me);
  MINE.me=MINE[d].slice();PAIRS.me=PAIRS[d];SIGN.me=SIGN[d];
  for(let i=0;i<responseCount;i++)OWN[`me:ack${i}`]=OWN[`${d}:ack${i}`];
  // kin() tables resolve .me from PLAYERS.me.motion, even when loaded later.
}

const kind = k => ({ 舉球: 'S', 自由球員: 'L', 攔中: 'M', 快攻: 'M', 舉對: 'O' })[PLAYERS[k].pos] || 'W';
let joined = false;
// once per page: her team moves into the first place and learns to know her
export function join(me) {
  if (joined) throw Error('one team at a time'); joined = true; dress(me); const id = me.team, first = { ...ROUTE }, cmd = { ...COMMAND };
  const G = TEAMS.gale; G.cap = 'ace'; G.tag = '攻擊最多變'; G.hint = '每個人的打法都不一樣，看清楚是誰要扣'; G.ai = { time: .058, read: .16, move: 1.12, rec: .74, smart: .72, adapt: .72, dig: .68, blkTime: .05, w: { L: 1.25, Q: 1, R: 1, P: .8 }, tempo: 1, srv: .72, tip: .16, wall: .28, zero: .2, combo: .35, aim: .64 };
  if (id !== 'gale') { const a = { ...TEAMS.gale }, b = { ...TEAMS[id] }; for (const k in TEAMS.gale) delete TEAMS.gale[k]; for (const k in TEAMS[id]) delete TEAMS[id][k]; Object.assign(TEAMS.gale, b, { id: 'gale' }); Object.assign(TEAMS[id], a, { id }); for (const T of BYTEAM) [T.gale, T[id]] = [T[id], T.gale]; WAS.gale = id; WAS[id] = 'gale'; }
  const T = TEAMS.gale, i = SPOTS[me.spot].i, off = T.six[i]; T.six = T.six.slice(); T.six[i] = 'me'; T.bench = [off, ...(T.bench || [])]; T.cap = T.cap || 'ace'; for (const t of Object.values(TEAMS)) if (t.id !== 'gale') t.bench = t.bench || [];
  // the plays and the routes everybody can learn, by what she does on the court
  const L = [...T.six, T.libero, ...T.bench]; HOME.splice(0, HOME.length, 'me', ...L.filter(k => k !== 'me')); ALL.splice(0, ALL.length, ...T.six, ...T.bench); const n = {}, like = {}; for (const k of HOME) { const q = kind(k), j = n[q] = (n[q] ?? -1) + 1; like[k] = first[k] && k !== 'me' ? k : q === 'S' ? 'setter' : q === 'L' ? 'libero' : q === 'O' ? (PLAYERS[k].lefty || k === 'me' ? 'lefty' : 'tang') : q === 'M' ? (PLAYERS[k].pos === '快攻' ? 'quick' : j % 2 ? 'han' : 'tower') : ['ace', 'elegant', 'xia'][j % 3]; ROUTE[k] = first[like[k]]; COMMAND[k] = cmd[like[k]]; const p = PLAYERS[k]; if (!p.tip) p.tip = '練了很久的一招'; if (!p.sp) { p.sp = { S: '迷霧快傳', L: '貼地飛燕', M: '高空封鎖', O: '側翼重擊', W: '斜線斬擊' }[q]; ART[k] = ART[like[k]]; SP_COL[k] = SP_COL[k] || T.col.acc; } }
  // who learns something together with whom: she and the setter first
  const S = HOME.find(k => kind(k) === 'S'), lib = T.libero, left = HOME.filter(k => k !== 'me' && k !== S && k !== lib), mid = left.find(k => kind(k) === 'M'), P = [me.spot === 'S' ? ['me', left.find(k => kind(k) === 'W')] : ['me', S], [mid, lib]], used = new Set(P.flat()), rest = HOME.filter(k => !used.has(k)); while (rest.length > 1) { const a = rest.shift(); P.push([a, rest.shift()]); }
  const names = [['第一球', '#ff5436'], ['貼地起飛', '#ffc832'], ['雙塔', '#5fd0c0'], ['甜蜜圈套', '#ff7fa8'], ['海風左旋', '#38b6e8']], how = [(a, b) => `${b}一出手，${a}就到了。`, (a, b) => `${b}貼著地板救起來，${a}從她頭上飛出去。`, (a, b) => `${a}和${b}一起起跳，對面分不出是誰要打。`, (a, b) => `${b}先跳，全場都看她，球在${a}手上。`, (a, b) => `${b}從後面衝上來，${a}收尾。`];
  for (const k in PARTNER) delete PARTNER[k]; for (const k in DUO) delete DUO[k]; HELPS.clear(); P.forEach(([a, b], j) => { if (me.spot === 'S' && j === 0) [a, b] = [b, a]; PARTNER[a] = b; PARTNER[b] = a; HELPS.add(b); DUO[[a, b].sort().join('+')] = { n: names[j][0], c: names[j][1], t: how[j](PLAYERS[a].name, PLAYERS[b].name) }; }); if (rest.length) { PARTNER[rest[0]] = 'me'; DUO[[rest[0], 'me'].sort().join('+')] = { n: '新人祭', c: '#a98bf5', t: how[2](PLAYERS[rest[0]].name, me.name) }; }
  // scenes that were written for one team are played by whoever does the same job in ours
  const slot = { setter: T.six[0], ace: T.six[1], quick: T.six[2], lefty: T.six[3], elegant: T.six[4], tower: T.six[5], libero: T.libero }, M = {}, taken = new Set(); const old = ['ace', 'setter', 'quick', 'lefty', 'elegant', 'tower', 'libero', 'xia', 'han', 'tang'];
  if (id !== 'gale') { for (const k of old) if (slot[k]) { M[k] = slot[k]; taken.add(slot[k]); } const spare = HOME.filter(k => !taken.has(k)); M.xia = spare[0] || T.six[1]; M.han = T.six[2]; M.tang = T.six[3]; } else for (const k of old) M[k] = k === off ? 'me' : k;
  const nm = [['曜晴', M.setter], ['阿颯', M.ace], ['小羽', M.quick], ['知夏', M.lefty], ['曼曼', M.elegant], ['以安', M.xia], ...old.map(k => [PLAYERS[k].name, M[k]])].sort((a, b) => b[0].length - a[0].length), say = s => { for (const [o, k] of nm) if (s.includes(o)) s = s.replaceAll(o, '\u0001' + old.length + k + '\u0002'); return s.replace(/\u000110(\w+)\u0002/g, (_, k) => PLAYERS[k].name); };
  const walk = v => typeof v === 'string' ? (M[v] || (/[\u4e00-\u9fff]/.test(v) ? say(v) : v)) : Array.isArray(v) ? v.map(walk) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, q]) => [(k in M) ? M[k] : k, walk(q)])) : v; T.mates = M;
  for (const B of [STORIES, EVENTS]) for (const k in B) { const o = walk(B[k]); if (new Set(o.pair).size < o.pair.length) { delete B[k]; continue; } if (o.act?.six && new Set(o.act.six).size < 6) delete o.act.six; if (o.act && !o.act.six) o.act.six = T.six.slice(); if (o.act?.six && o.act.by && ![...o.act.six, T.libero].includes(o.act.by)) o.act.six[({ S: 0, W: 1, M: 2, O: 3 })[kind(o.act.by)] ?? 1] = o.act.by; if (o.act) for (const q of o.pair) if (q !== T.libero && !o.act.six.includes(q)) { const j = [...o.act.six.keys()].filter(j => !o.pair.includes(o.act.six[j]) && o.act.six[j] !== o.act.by), g = { S: 0, M: 2, O: 3, W: 1 }[kind(q)]; o.act.six[j.includes(g) ? g : j.at(-1)] = q; } B[k] = o; }
  if (id !== 'gale') { const us = s => typeof s === 'string' ? s.replaceAll('颶風', T.short) : Array.isArray(s) ? s.map(us) : s; CHAPTERS.forEach((C, i) => { if (C.rival === id) { const { q, ...o } = GALE; Object.assign(C, o); C.foe.tri = ['ace', 'quick', 'setter']; C.q2 = C.q2.replace(/會會.*|見王座.*/, q); C.t = '很大聲的隊伍'; INFO[i] = INFO[i].map((I, j) => ({ ...I, n: GALE_INFO[j][0], t: GALE_INFO[j][1] })); } else for (const k in C) if (Array.isArray(C[k])) C[k] = us(C[k]); }); }
  FRIENDS.forEach((L, c) => { FRIENDS[c] = L.map((f,slot) => ({...walk(f),slot})).filter((f, i, A) => f.k !== 'me' && A.findIndex(q => q.k === f.k) === i).map(f => id === 'gale' ? f : f); });
  return T;
}
export { was };
