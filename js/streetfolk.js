// The people of the town who play as well: six teams of three, one for every net. All of them grown-ups with a job, none of them in the league.
// Looks, kits and strengths are added to the tables the players of the league are in, so the rest of the game does not know the difference.
import { TEAMS, PLAYERS, SP_COL, takesAfter } from './config.js';
import { LOOKS, KITS } from './looks.js';
import { OWN, MINE, PAIRS, SIGN, HABIT } from './own.js';
import { responseCount } from './acknowledge.js';
import { SIGNATURE } from './film.js';
import { NATURE } from './anim.js';
import { WAY, RHYTHM } from './ways.js';

const pl = (key, name, no, age, h, pos, pow, jump, spd, rec, blk, srv, o = {}) => { PLAYERS[key] = { m: key, name, no, age, h, pos, pow, jump, spd, rec, blk, srv, ...o }; };
const shape = (o = {}) => ({ lid: 0, arc: 0, peak: 0, crook: 0, w: 0, jaw: 0, chin: 0, cheek: 0, eye: .06, eyeH: .02, tilt: 0, gap: 0, eyeY: 0, iris: 1.02, brow: .001, arch: .001, tail: 0, stroke: .08, nose: 0, mw: 0, my: 0, lip: 0, mark: [0, 1.575, 0, 0], ...o });
const look = (key, style, skin, hair, eye, build, s, o = {}) => { LOOKS[key] = { style, skin, hair, root: [.25, 1], eye, shape: shape(s), build, line: .02, ...o }; };

// --- 公園晨練隊: up at six every morning. They hardly ever hit hard and hardly ever drop a ball ---
pl('s_mei', '周美蘭', 6, 46, 1.62, '舉球', .44, .46, .62, .84, .30, .66); look('s_mei', 'cloud', '#f3cdae', ['#6a5a58', '#93807a', '#d8c8bc', '#ff8aa0'], ['#3a2116', '#8a5a34', '#f0c890'], .35, { jaw: .04, cheek: .003, eye: -.02, mw: .12, lip: .001 });
pl('s_chun', '黃春香', 8, 49, 1.60, '後排', .52, .44, .58, .88, .28, .60); look('s_chun', 'neat', '#efc4a2', ['#4a3f44', '#6f6166', '#b5a6aa', '#ffd84a'], ['#2a1c10', '#7a5a34', '#e6c48a'], .5, { jaw: .06, cheek: .004, eye: -.03, tilt: -.05, mw: .14 });
pl('s_yue', '林月嬌', 3, 44, 1.66, '主攻', .64, .52, .60, .78, .42, .62); look('s_yue', 'shortpony', '#f6d2b6', ['#3a2a2a', '#6b4c46', '#b99488', '#62c06a'], ['#33221a', '#8a5f3c', '#edc48c'], .3, { jaw: .02, eye: .0, tilt: .04, mw: .08 });
// --- 商店街聯隊: the baker, the fishmonger, the florist ---
pl('s_ayu', '江阿玉', 1, 33, 1.72, '主攻', .80, .66, .66, .62, .60, .70); look('s_ayu', 'crop', '#e3b48c', ['#232a33', '#3d4854', '#97a6b4', '#3f8fe0'], ['#1a2a3a', '#3f6a94', '#a8d4f0'], .75, { jaw: .08, tilt: .06, stroke: .14, mw: .14 });
pl('s_mai', '許小麥', 5, 28, 1.68, '舉球', .56, .66, .78, .72, .40, .66); look('s_mai', 'odango', '#fbdcc2', ['#7a5236', '#a97a50', '#ecc898', '#ff8a5c'], ['#4a2c0c', '#b0782c', '#ffe09a'], 0, { cheek: .004, eye: .12, eyeH: .10, mw: .04 });
pl('s_hua', '沈花若', 7, 30, 1.74, '主攻', .68, .72, .76, .70, .48, .74); look('s_hua', 'longwave', '#fde2d6', ['#5a3a3e', '#8a5c60', '#dcb0ac', '#f48aa8'], ['#3a1a2a', '#9a4a6a', '#f4b0c8'], .05, { jaw: -.02, eye: .12, tilt: -.05, mw: -.02 });
// --- 河堤慢跑團: they never stand still ---
pl('s_feng', '羅曉風', 9, 26, 1.75, '快攻', .70, .82, .96, .68, .50, .64); look('s_feng', 'spark', '#efc09a', ['#3a3226', '#8f7a52', '#e6d2a0', '#5fc3cf'], ['#1c3a2a', '#3f8f62', '#b0eccc'], 0, { jaw: -.02, eye: .08, tilt: .10, stroke: .12, mw: .12 });
pl('s_lan', '方嵐', 4, 29, 1.70, '舉球', .56, .70, .92, .74, .40, .66); look('s_lan', 'samurai', '#f4cdae', ['#1f2a2c', '#38494c', '#8fa6a8', '#5fc3cf'], ['#12343a', '#2f7f88', '#a0e4e2'], .1, { eye: .05, tilt: .08, stroke: .13 });
pl('s_qing', '莊晴', 2, 27, 1.66, '後排', .58, .68, .94, .86, .30, .60); look('s_qing', 'sidetail', '#fbd8bc', ['#6a3a2a', '#9c5e40', '#e6b088', '#ffc832'], ['#46200c', '#b0601c', '#ffce7a'], -.1, { cheek: .003, eye: .13, eyeH: .12, mw: .08 });
// --- 總務課聯隊: our own colleagues from the fourth floor, who own the roof at lunchtime ---
pl('s_ru', '魏如意', 4, 34, 1.70, '舉球', .60, .60, .70, .76, .46, .86); look('s_ru', 'goggle', '#fbe0cf', ['#26222a', '#3f3a46', '#9a94a6', '#26324a'], ['#1c2430', '#4a6280', '#b8d6ee'], .05, { jaw: 0, eye: .02, tilt: .02, brow: 0 });
pl('s_ke', '柯靜', 12, 31, 1.82, '攔中', .76, .68, .60, .54, .88, .60); look('s_ke', 'inkbob', '#fae4da', ['#1c1a22', '#312d3c', '#8f8aa4', '#ffc832', '#5b86c4'], ['#2a2e3a', '#6f7a94', '#d6def0'], .6, { eye: .03, eyeH: -.08, tilt: .06, mw: -.04 });
pl('s_dan', '曾丹', 10, 29, 1.76, '主攻', .82, .74, .72, .64, .60, .72); look('s_dan', 'halfup', '#f6cfb2', ['#4a2a22', '#7a4a3a', '#c89a84', '#ff5436'], ['#3a1408', '#a8481c', '#ffb884'], .3, { eye: .09, tilt: .09, stroke: .14, mw: .10 });
// --- 坡道宅配隊: a hundred parcels a day, up and down these stairs ---
pl('s_shan', '侯小山', 11, 27, 1.80, '主攻', .88, .88, .80, .58, .66, .72); look('s_shan', 'cannon', '#dba47e', ['#2a1f1c', '#4c3830', '#a68a7c', '#ff8a3c'], ['#3a1d08', '#a8661c', '#ffd070'], .6, { jaw: .07, eye: .10, tilt: .10, stroke: .16, mw: .16 });
pl('s_die', '簡蝶', 3, 25, 1.69, '舉球', .58, .78, .92, .70, .42, .74); look('s_die', 'twin', '#f8d4bc', ['#40303c', '#6c505f', '#c49fb0', '#ff8a3c'], ['#3a1230', '#8f3a72', '#f6aede'], -.05, { eye: .13, eyeH: .10, tilt: .04, mw: 0 });
pl('s_wen', '溫亞', 8, 30, 1.86, '攔中', .82, .78, .66, .50, .92, .58); look('s_wen', 'giant', '#e6b48c', ['#33261f', '#5c4636', '#b2967e', '#ff8a3c'], ['#2a1c10', '#8a6434', '#f2cc88'], .85, { jaw: .06, eye: .04, eyeH: -.06, mw: .04 });
// --- 沙灘高手: they play on sand, barefoot, against the wind ---
pl('s_hai', '海棠', 1, 28, 1.83, '主攻', .94, .92, .86, .76, .74, .88, { star: 1, sp: '浪頭重扣' }); look('s_hai', 'wave', '#c98e66', ['#8a6a44', '#c9a56c', '#f8e4b0', '#ff6a4f'], ['#123a4a', '#2f8fb4', '#aeeaf8'], .55, { jaw: .04, eye: .12, tilt: .09, stroke: .15, mw: .14 });
pl('s_sha', '沙莉', 7, 26, 1.77, '舉球', .74, .86, .92, .84, .56, .82); look('s_sha', 'braidtail', '#bd8058', ['#1f1a1c', '#3a2e30', '#957c78', '#ffc832'], ['#2a1408', '#8f5424', '#f4bc7a'], .25, { eye: .10, tilt: .06, stroke: .13, mw: .10 });
pl('s_bo', '白浪', 5, 31, 1.80, '主攻', .88, .88, .88, .82, .70, .84); look('s_bo', 'slick', '#d6a078', ['#9a8f86', '#cfc6ba', '#fbf6ec', '#5fc3cf'], ['#1c3444', '#4f86a8', '#c4e6f6'], .45, { jaw: .02, eye: .04, eyeH: -.04, tilt: .10, stroke: .10, mw: .02 });

const ai = o => ({ time: .070, read: .18, move: 1.06, rec: .66, smart: .5, adapt: .5, dig: .60, blkTime: .055, w: { L: 1.1, Q: 0, R: 1, P: 0 }, tempo: 1.04, srv: .6, tip: .14, wall: .3, combo: 0, aim: .5, ...o });
const team = (id, name, short, col, k, s, pat, six, o, line, kit) => { TEAMS[id] = { id, name, short, street: 1, cap: six[1], tag: line[0], hint: line[1], col, six: [six[0], six[1], six[1], six[2], six[0], six[2]], libero: six[0], bench: [], ai: ai(o) }; KITS[id] = { pat, k, s, ...kit }; for (const p of six) SP_COL[p] = SP_COL[p] || col.main; };
team('st_park', '公園晨練隊', '晨練', { main: '#4f9f5a', acc: '#ffe08a', dark: '#1f4a34' }, ['#6cbf72', '#fff3c4', '#2f6b4a', '#1f4a34', '#3f7f5a', '#ffd84a', '#2a4a3c', '#ffffff'], ['#ffffff', '#6cbf72', '#ffd84a'], .1, ['s_mei', 's_yue', 's_chun'], { rec: .74, dig: .70, tip: .34, smart: .55, tempo: 1.14, w: { L: 1, Q: 0, R: 1, P: 0 }, wall: .12 }, ['什麼球都接得起來', '她們很少重扣，常常輕輕吊在前面']);
team('st_shop', '商店街聯隊', '商店街', { main: '#e8643c', acc: '#fff0c8', dark: '#4a2430' }, ['#ff8a5c', '#fff6e0', '#a8442c', '#5a2a2c', '#7a3a34', '#ffd84a', '#4a2a2c', '#ffffff'], ['#fff6e0', '#e8643c', '#ffd84a'], .2, ['s_mai', 's_ayu', 's_hua'], { w: { L: 1.5, Q: 0, R: .9, P: 0 }, srv: .66, wall: .28 }, ['每個人打法都不一樣', '賣魚的江阿玉打得最重，先盯住她']);
team('st_run', '河堤慢跑團', '慢跑團', { main: '#2f9fb0', acc: '#f4ff8a', dark: '#12404e' }, ['#48b8c8', '#f4ff8a', '#1f6a7c', '#12404e', '#1a5666', '#f4ff8a', '#163a46', '#ffffff'], ['#ffffff', '#48b8c8', '#f4ff8a'], 2, ['s_lan', 's_feng', 's_qing'], { move: 1.2, dig: .70, tempo: .90, tip: .10, smart: .56 }, ['腳程快，球很難落地', '扣球落在邊線上，她們才追不到']);
team('st_work', '總務課聯隊', '總務課', { main: '#4a6fc0', acc: '#ffffff', dark: '#1b2a5c' }, ['#f4f7fb', '#4a6fc0', '#2a4686', '#1b2a5c', '#2a3f78', '#ff5436', '#22305c', '#4a6fc0'], ['#ffffff', '#4a6fc0', '#ff5436'], .3, ['s_ru', 's_dan', 's_ke'], { srv: .82, smart: .66, wall: .42, adapt: .7 }, ['發球很準，會記住你的習慣', '不要一直打同一個方向']);
team('st_slope', '坡道宅配隊', '宅配隊', { main: '#d8702a', acc: '#1f2a3c', dark: '#1f2a3c' }, ['#ff9a48', '#26324a', '#26324a', '#1a2233', '#26324a', '#ffffff', '#1f2736', '#ffffff'], ['#26324a', '#ff9a48', '#ffffff'], 1, ['s_die', 's_shan', 's_wen'], { w: { L: 1.4, Q: 0, R: 1.2, P: 0 }, wall: .46, smart: .6, blkTime: .045 }, ['每天爬樓梯，跳得特別高', '前面的手很高，吊球或打手出界']);
team('st_sand', '沙灘高手', '沙灘', { main: '#f2b22e', acc: '#1f5f8a', dark: '#17405e' }, ['#ffd05a', '#2f86b8', '#2f86b8', '#17405e', '#2a6f9c', '#ff6a4f', '#17405e', '#ffffff'], ['#2f86b8', '#ffd05a', '#ff6a4f'], .4, ['s_sha', 's_hai', 's_bo'], { read: .14, move: 1.18, rec: .80, dig: .74, smart: .80, adapt: .85, srv: .84, tip: .20, wall: .40, aim: .66, blkTime: .040 }, ['在沙上也跳得起來的三個人', '她們什麼都會。一傳要接好，每一球都換打法']);

export const STREET = ['st_park', 'st_shop', 'st_run', 'st_work', 'st_slope', 'st_sand'];

// How they stand, walk and are glad about a point: each of them has learned it from another player of the league, never two of one team from the same company.
const LIKE = {
  s_mei: 't_rill', s_chun: 'p_moss', s_yue: 'i_wave', s_ayu: 'b_wall', s_mai: 'r_click', s_hua: 'f_prism', s_feng: 'r_swing', s_lan: 'c_violet', s_qing: 'b_libero',
  s_ru: 'c_goggle', s_ke: 'p_ash', s_dan: 'r_echo', s_shan: 'i_cannon', s_die: 'b_cannon', s_wen: 'i_giant', s_hai: 't_wake', s_sha: 'r_brass', s_bo: 'c_spark',
};
for (const k in LIKE) { const d = LIKE[k]; takesAfter(k, d); MINE[k] = MINE[d].slice(); PAIRS[k] = PAIRS[d]; SIGN[k] = SIGN[d]; for (let i = 0; i < responseCount; i++) OWN[`${k}:ack${i}`] = OWN[`${d}:ack${i}`]; for (const T of [HABIT, SIGNATURE, NATURE, WAY, RHYTHM]) if (T[d] !== undefined && T[k] === undefined) T[k] = T[d]; }
