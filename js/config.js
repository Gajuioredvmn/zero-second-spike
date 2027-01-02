// Court, team and roster data. No rendering code in here.

// the team the player joins changes places with the first one (career.js): tables kept per team are entered here, and `was` tells whose pictures and recordings a place stands for
export const BYTEAM = [], byTeam = T => (BYTEAM.push(T), T), WAS = {}, was = id => WAS[id] || id;
// tables that know everybody by name know the player's own player as well: she has the habits of the one she takes after
const TABLES = [], TAKES = { me: () => PLAYERS.me?.motion || PLAYERS.me?.voice || 'ace' }, put = (T, k) => { if (!Object.getOwnPropertyDescriptor(T, k)) Object.defineProperty(T, k, { get: () => T[TAKES[k]()], set() {}, enumerable: false, configurable: true }); };
export const kin = (...L) => { for (const T of L) { TABLES.push(T); for (const k in TAKES) put(T, k); } }, takesAfter = (k, d) => { TAKES[k] = () => d; for (const T of TABLES) put(T, k); };
export const G = 9.81;
export const NET = 2.24;        // women's net height (m)
export const BALL_R = 0.105;
export const HALF_W = 4.5;      // half court width
export const HALF_L = 9;        // half court length
export const ATTACK_LINE = 3;

// ratings are 0..1. `m` = which 3D model; the painted sheet is <model>_<team>.webp. Everyone is an adult league player.
const pl = (m, name, no, age, h, pos, pow, jump, spd, rec, blk, srv, o = {}) => ({ m, name, no, age, h, pos, pow, jump, spd, rec, blk, srv, ...o });
export const PLAYERS = {
  // --- 港灣颶風 (the player's team) ---
  ace:     pl('ace', '陳颯', 4, 24, 1.80, '主攻', .92, .86, .78, .66, .62, .84, { sp: '破牆重砲', tip: '連攔網的手都轟得開' }),
  setter:  pl('setter', '林曜晴', 1, 25, 1.74, '舉球', .52, .62, .80, .62, .50, .62, { sp: '二次強襲', tip: '假裝托球，直接點過網' }),
  quick:   pl('quick', '方小羽', 7, 23, 1.70, '快攻', .72, .98, .96, .48, .58, .50, { sp: '零秒快攻', tip: '球還沒托，人已經在空中' }),
  lefty:   pl('lefty', '葉知夏', 9, 26, 1.81, '舉對', .86, .80, .74, .50, .66, .92, { lefty: true, sp: '左手魔彈', tip: '繞過攔網的側旋彎球' }),
  elegant: pl('elegant', '蘇曼', 11, 27, 1.78, '主攻', .78, .80, .82, .84, .58, .72, { sp: '月弧斜殺', tip: '貼著網切出的超銳角' }),
  tower:   pl('tower', '高凝', 12, 28, 1.90, '攔中', .74, .66, .62, .40, .94, .52, { sp: '銀色高牆', tip: '從更高的地方打下來' }),
  libero:  pl('libero', '丁鈴', 2, 24, 1.64, '自由球員', .30, .60, .98, .98, .10, .40, { sp: '貼地飛燕', tip: '救得到別人救不到的球' }),
  // on the bench, until somebody sends them in
  xia:     pl('xia', '夏以安', 8, 24, 1.77, '主攻', .70, .76, .84, .80, .54, .99, { sp: '海風飄球', tip: '球會自己飄，誰也猜不到落點', good: '發球最強' }),
  han:     pl('han', '韓青', 15, 28, 1.89, '攔中', .84, .70, .60, .38, .99, .46, { sp: '斷崖', tip: '她站在網前，前面就沒有路', good: '攔網最高' }),
  tang:    pl('tang', '唐果', 10, 25, 1.75, '舉對', .72, .84, .90, .60, .56, .74, { sp: '甜蜜騙局', tip: '看起來甜甜的，其實會騙人', good: '最會騙人' }),
  // --- 鐵壁鋼構 ---
  i_goggle: pl('goggle', '白芷', 3, 26, 1.75, '舉球', .46, .60, .74, .60, .56, .66),
  i_cannon: pl('cannon', '馬若晨', 8, 25, 1.82, '主攻', .90, .78, .72, .62, .66, .78, { star: 1, sp: '怒濤重擊' }),
  i_wall:   pl('wall', '石磊磊', 5, 29, 1.92, '攔中', .80, .70, .66, .42, .98, .55, { star: 1, sp: '鋼鐵天幕' }),
  i_violet: pl('violet', '何沐', 15, 24, 1.80, '舉對', .74, .72, .70, .50, .74, .62),
  i_wave:   pl('wave', '鄭穗', 17, 26, 1.79, '主攻', .72, .70, .72, .70, .66, .60),
  i_giant:  pl('giant', '卓玥', 13, 27, 1.90, '攔中', .70, .64, .60, .40, .90, .50),
  i_libero: pl('libero', '游晴', 1, 25, 1.66, '自由球員', .30, .60, .90, .88, .10, .40),
  // --- 閃電宅配 ---
  b_shadow: pl('shadow', '江映雪', 2, 25, 1.75, '舉球', .52, .66, .84, .64, .54, .66),
  b_wave:   pl('wave', '溫如玉', 14, 28, 1.78, '主攻', .78, .78, .80, .80, .56, .70, { star: 1, sp: '隨風斜擊' }),
  b_spark:  pl('spark', '雷恩熙', 10, 23, 1.76, '快攻', .78, .94, .98, .46, .62, .60, { star: 1, sp: '落雷快攻' }),
  b_violet: pl('violet', '凌霜', 6, 27, 1.80, '舉對', .84, .82, .80, .52, .66, .86, { star: 1, sp: '紫電一閃' }),
  b_cannon: pl('cannon', '簡若彤', 9, 24, 1.79, '主攻', .76, .76, .78, .66, .60, .66),
  b_wall:   pl('wall', '秦嵐', 12, 26, 1.86, '攔中', .72, .72, .74, .42, .84, .52),
  b_libero: pl('libero', '曾小鹿', 5, 23, 1.63, '自由球員', .30, .60, .95, .92, .10, .40),
  // --- 王座電機 ---
  c_shadow: pl('shadow', '沈墨', 16, 24, 1.77, '舉球', .60, .70, .86, .70, .60, .78, { star: 1, sp: '無影托球' }),
  c_queen:  pl('queen', '趙凰', 18, 27, 1.85, '主攻', .99, .92, .84, .74, .74, .97, { star: 1, sp: '女王的裁決' }),
  c_giant:  pl('giant', '高雲朵', 20, 26, 1.96, '攔中', .84, .72, .64, .44, .96, .58, { star: 1, sp: '雲端高牆' }),
  c_goggle: pl('goggle', '裴知秋', 7, 28, 1.81, '舉對', .82, .78, .78, .56, .68, .80),
  c_violet: pl('violet', '封玄', 11, 25, 1.82, '主攻', .84, .82, .82, .78, .64, .80),
  c_spark:  pl('spark', '莫子安', 4, 26, 1.84, '攔中', .78, .84, .84, .46, .82, .60),
  c_libero: pl('libero', '宮一諾', 3, 27, 1.65, '自由球員', .30, .60, .98, .95, .10, .40),
  // --- 碧潮海運 ---
  t_chart:  pl('t_chart', '路澄', 6, 27, 1.76, '舉球', .53, .68, .89, .78, .53, .68),
  t_wake:   pl('t_wake', '徐海棠', 11, 25, 1.82, '主攻', .86, .87, .88, .87, .57, .75, { star: 1, sp: '後排進攻' }),
  t_reef:   pl('t_reef', '田佳禾', 12, 28, 1.87, '攔中', .71, .72, .74, .59, .90, .61),
  t_sail:   pl('t_sail', '顧言希', 7, 24, 1.80, '舉對', .82, .85, .86, .70, .62, .84, { lefty: true }),
  t_rill:   pl('t_rill', '周恬', 2, 26, 1.78, '主攻', .76, .79, .89, .92, .58, .69),
  t_bank:   pl('t_bank', '楊汐', 18, 23, 1.84, '快攻', .73, .86, .88, .54, .75, .63),
  t_pearl:  pl('t_pearl', '孟小滿', 1, 25, 1.65, '自由球員', .30, .71, .99, .99, .10, .40, { star: 1, sp: '追身救球' }),
  // --- 節拍音響 ---
  r_tempo:  pl('r_tempo', '岑之音', 3, 26, 1.75, '舉球', .62, .74, .86, .69, .50, .79, { star: 1, sp: '二次吊球' }),
  r_brass:  pl('r_brass', '葉真', 16, 28, 1.81, '主攻', .87, .80, .78, .77, .65, .83),
  r_sync:   pl('r_sync', '殷巧', 9, 24, 1.79, '快攻', .76, .95, .93, .48, .72, .66),
  r_echo:   pl('r_echo', '柳可欣', 8, 25, 1.82, '舉對', .84, .83, .82, .57, .68, .78),
  r_swing:  pl('r_swing', '蔡南星', 14, 23, 1.77, '主攻', .79, .89, .88, .82, .58, .74, { star: 1, sp: '變速輕拍' }),
  r_bass:   pl('r_bass', '胡安玲', 10, 27, 1.90, '攔中', .78, .71, .68, .45, .92, .62),
  r_click:  pl('r_click', '林檬', 5, 24, 1.63, '自由球員', .30, .64, .97, .94, .10, .40),
  // --- 青岳林業 ---
  p_stem:   pl('p_stem', '杜映竹', 1, 29, 1.79, '舉球', .57, .65, .76, .69, .68, .70),
  p_ridge:  pl('p_ridge', '沈初陽', 5, 25, 1.85, '主攻', .92, .86, .77, .72, .72, .85),
  p_ash:    pl('p_ash', '翁如月', 15, 28, 1.93, '攔中', .85, .75, .65, .46, .92, .60, { star: 1, sp: '高點快攻' }),
  p_peak:   pl('p_peak', '簡若松', 17, 26, 1.88, '舉對', .97, .88, .73, .58, .76, .91, { lefty: true, star: 1, sp: '左手直線' }),
  p_leaf:   pl('p_leaf', '秦青禾', 10, 24, 1.80, '主攻', .81, .84, .82, .82, .66, .73),
  p_grove:  pl('p_grove', '彭若川', 6, 25, 1.87, '攔中', .82, .80, .72, .47, .86, .62),
  p_moss:   pl('p_moss', '高妙', 13, 27, 1.68, '自由球員', .30, .59, .92, .94, .10, .40),
  // --- 極光光電 ---
  f_lens:   pl('f_lens', '何星辰', 2, 26, 1.76, '舉球', .56, .67, .85, .68, .51, .88),
  f_dawn:   pl('f_dawn', '梁明夏', 13, 24, 1.80, '主攻', .86, .86, .86, .78, .62, .98, { star: 1, sp: '急墜飄球' }),
  f_arc:    pl('f_arc', '邱霽', 7, 25, 1.83, '快攻', .80, .89, .89, .51, .76, .80),
  f_glint:  pl('f_glint', '宋羽白', 11, 28, 1.84, '舉對', .91, .85, .78, .62, .71, .94, { star: 1, sp: '跳發強攻' }),
  f_prism:  pl('f_prism', '江雨桐', 4, 25, 1.79, '主攻', .80, .78, .86, .85, .62, .92, { lefty: true }),
  f_halo:   pl('f_halo', '石沐光', 19, 27, 1.89, '攔中', .75, .72, .70, .44, .90, .86),
  f_lux:    pl('f_lux', '唐心', 9, 23, 1.64, '自由球員', .30, .65, .98, .95, .10, .40),
};

// Rotation order [pos1..pos6] at the first serve, 5-1 system: setter, outside, middle, opposite, outside, middle.
// The libero covers whichever middle is in the back row.
export const TEAMS = {
  gale: { id: 'gale', name: '港灣颶風', short: '颶風', col: { main: '#fbfaf6', acc: '#ff3b1f', dark: '#1d2c63' }, six: ['setter', 'ace', 'quick', 'lefty', 'elegant', 'tower'], libero: 'libero', bench: ['xia', 'han', 'tang'] },
  iron: { id: 'iron', name: '鐵壁鋼構', short: '鐵壁', cap: 'i_cannon', tag: '攔網像牆一樣高', hint: '牆一合起來就別硬打。快攻、吊球，或是打她們的手出界', col: { main: '#2b2d34', acc: '#ffc21a', dark: '#0e0f12' }, six: ['i_goggle', 'i_cannon', 'i_wall', 'i_violet', 'i_wave', 'i_giant'], libero: 'i_libero',
    ai: { time: .075, read: .20, move: 1.06, rec: .66, smart: .48, adapt: .55, dig: .70, blkTime: .055, w: { L: 1.1, Q: .7, R: 1.0, P: .3 }, tempo: 1.12, srv: .55, tip: .10, wall: .46, combo: .10, aim: .55 } },
  bolt: { id: 'bolt', name: '閃電宅配', short: '閃電', cap: 'b_wave', tag: '快攻快到看不見', hint: '會繞到舉球員背後打，也會突然切進中間。看準了再選邊守', col: { main: '#6a35e8', acc: '#d9ff3a', dark: '#1b0e44' }, six: ['b_shadow', 'b_wave', 'b_spark', 'b_violet', 'b_cannon', 'b_wall'], libero: 'b_libero',
    ai: { time: .060, read: .17, move: 1.12, rec: .70, smart: .62, adapt: .7, dig: .64, blkTime: .05, w: { L: .8, Q: 1.5, R: .9, P: .9 }, tempo: .92, srv: .65, tip: .16, wall: .17, zero: .55, combo: .50, aim: .55 } },
  crown: { id: 'crown', name: '王座電機', short: '王座', cap: 'c_queen', tag: '三連霸的聯盟女王', hint: '她們記得你打過的每一球，還會假裝要扣。每一球都要換招', col: { main: '#a3132c', acc: '#ffd36b', dark: '#2b0610' }, six: ['c_shadow', 'c_queen', 'c_giant', 'c_goggle', 'c_violet', 'c_spark'], libero: 'c_libero',
    ai: { time: .042, read: .13, move: 1.2, rec: .80, smart: .82, adapt: .9, dig: .70, blkTime: .038, w: { L: 1.3, Q: 1.0, R: .9, P: 1.0 }, tempo: .95, srv: .85, tip: .14, wall: .33, zero: .20, combo: .38, aim: .65 } },
  tide: { id: 'tide', name: '碧潮海運', short: '碧潮', cap: 't_wake', tag: '追防後排反擊', hint: '自由球員補深區，舉球員一接好就找後排。先吊網前，防她們從三米線起跳。', col: { main: '#087881', acc: '#8dffce', dark: '#073343' }, six: ['t_chart', 't_wake', 't_reef', 't_sail', 't_rill', 't_bank'], libero: 't_pearl',
    ai: { time: .052, read: .15, move: 1.17, rec: .81, smart: .64, adapt: .65, dig: .81, blkTime: .052, w: { L: 1, Q: .6, R: .8, P: 1.8 }, tempo: 1.03, srv: .62, tip: .13, wall: .19, zero: .08, combo: .23, aim: .63 } },
  beat: { id: 'beat', name: '節拍音響', short: '節拍', cap: 'r_tempo', tag: '快慢交錯的二次球', hint: '看舉球員的肩線。她能直接吊空檔，也能等攔網落下再托給兩翼。', col: { main: '#ee5428', acc: '#fff0be', dark: '#471e34' }, six: ['r_tempo', 'r_brass', 'r_sync', 'r_echo', 'r_swing', 'r_bass'], libero: 'r_click',
    ai: { time: .056, read: .16, move: 1.12, rec: .72, smart: .76, adapt: .74, dig: .62, blkTime: .05, w: { L: 1.15, Q: 1.08, R: 1, P: .74 }, tempo: 1.01, srv: .66, tip: .24, wall: .20, zero: .12, combo: .46, aim: .68 } },
  pine: { id: 'pine', name: '青岳林業', short: '青岳', cap: 'p_peak', tag: '右翼左手高打', hint: '高球多給左手舉對打直線。先守邊線，再盯中間跟進的攔中。', col: { main: '#215133', acc: '#f4d07c', dark: '#0c2630' }, six: ['p_stem', 'p_ridge', 'p_ash', 'p_peak', 'p_leaf', 'p_grove'], libero: 'p_moss',
    ai: { time: .058, read: .18, move: 1.08, rec: .71, smart: .68, adapt: .63, dig: .67, blkTime: .041, w: { L: 1.1, Q: .63, R: 1.9, P: .7 }, tempo: 1.09, srv: .77, tip: .07, wall: .34, zero: .04, combo: .18, aim: .67 } },
  flare: { id: 'flare', name: '極光光電', short: '極光', cap: 'f_dawn', tag: '長短飄球破一傳', hint: '會發兩人之間，也會突然發短。先接穩，別讓她們抓到回球路線。', col: { main: '#2045b8', acc: '#f9a2df', dark: '#101c4b' }, six: ['f_lens', 'f_dawn', 'f_arc', 'f_glint', 'f_prism', 'f_halo'], libero: 'f_lux',
    ai: { time: .053, read: .15, move: 1.12, rec: .74, smart: .75, adapt: .77, dig: .64, blkTime: .047, w: { L: 1, Q: .96, R: 1.15, P: .9 }, tempo: .99, srv: .87, tip: .14, wall: .26, zero: .14, combo: .28, aim: .76 } },
};
// signature colours for the finishing moves
export const SP_COL = { ace: '#ff2f14', setter: '#19c9b8', quick: '#ffc400', lefty: '#a24bff', elegant: '#3fa2ff', tower: '#b9c6dc', xia: '#46bfe8', han: '#4fae8c', tang: '#ff6f9a', i_cannon: '#ff8a00', i_wall: '#ffc21a', b_spark: '#c9f000', b_violet: '#a24bff', b_wave: '#35c98e', c_queen: '#ff1744', c_giant: '#19b5a5', c_shadow: '#6fa8ff',
  t_wake: '#8dffce', t_pearl: '#8dffce', r_tempo: '#fff0be', r_swing: '#fff0be', p_ash: '#f4d07c', p_peak: '#f4d07c', f_dawn: '#f9a2df', f_glint: '#f9a2df' };

// What a finishing move does. break: straight through the hands; flash: there before anybody moves; curve: bends round everything; moon: an impossible angle just behind the net;
// high: from above every block; trick: everybody sees a ball that is not there; drift: a ball that floats and will not say where it comes down; swallow: a dive that reaches anything; line, verdict: rivals only. A blocker with 'high' can also use it at the net.
export const ART = { ace: 'break', quick: 'flash', lefty: 'curve', elegant: 'moon', tower: 'high', setter: 'trick', libero: 'swallow', xia: 'drift', han: 'high', tang: 'trick', i_cannon: 'break', i_wall: 'high', b_wave: 'curve', b_spark: 'flash', b_violet: 'line', c_queen: 'verdict', c_giant: 'high', c_shadow: 'trick',
  t_wake: 'moon', t_pearl: 'swallow', r_tempo: 'trick', r_swing: 'curve', p_ash: 'high', p_peak: 'line', f_dawn: 'drift', f_glint: 'break' };
// how well two people know each other: points needed for one, two, three hearts
export const HEARTS = [18, 50, 110];
export const RIVALS = ['iron', 'bolt', 'tide', 'beat', 'pine', 'flare', 'crown'];

// How close to the touch the finger has to let go, in real seconds: perfect / good. Everything else still plays the ball, only less well.
export const WINDOWS = {
  easy:   { p: .105, g: .220 },
  normal: { p: .070, g: .150 },
  hard:   { p: .046, g: .100 },
};
// how the rival team's habits change with the chosen difficulty
export const LEVELS = {
  easy:   { time: 1.30, read: .05, dig: .12, rec: -.03, blk: 1.4, smart: -.12, move: .98, pow: .97, bite: 1.1, learn: .65, combo: .5, far: .12, aim: -.12, our: 1.10, trick: 0, late: .4, star: .10 },
  normal: { time: .88, read: -.02, dig: .35, rec: .06, blk: .82, smart: .08, move: 1.05, pow: 1.10, bite: 1.8, learn: 1, combo: 1, far: .18, aim: .08, our: 1.04, trick: .20, late: .38, star: .30 },
  hard:   { time: .62, read: -.05, dig: .42, rec: .11, blk: .60, smart: .17, move: 1.12, pow: 1.14, bite: 1.6, learn: 1.25, combo: 1.25, far: .22, aim: .15, our: 1, trick: .42, late: .50, star: .38 },
};

export const OPTION_NAME = { L: '左翼', Q: '快攻', R: '右翼', P: '後排', D: '二次球' };

// what they shout after their own point (the libero: after a great save)
export const LINES = {
  ace: ['看到沒？這就是王牌！', '下一球，也給我！', '攔不住的！'], setter: ['呵呵，騙到了！', '沒想到吧？'], quick: ['太慢了，太慢了！', '一瞬間就沒囉！'], lefty: ['左手，很難猜吧？', '繞過去了。'], elegant: ['剛剛好，壓線。', '呵呵，漂亮吧？'], tower: ['此路不通！', '想都別想！'], libero: ['還沒落地！', '哈哈，我接到了！'], xia: ['哇，進了！', '太開心了！'], han: ['好。再來。', '漂亮。'], tang: ['哈哈，騙到了！', '甜不甜？'],
  i_cannon: ['攔得住就來呀！'], i_wall: ['想過我這關？'], b_wave: ['風向，變了。'], b_spark: ['哈哈，打雷囉！'], b_violet: ['看清楚了嗎？'], c_shadow: ['看錯人囉。'], c_queen: ['這一分，我收下了。'], c_giant: ['太低了。'],
};
// which point each of these lines belongs to: k spike or serve, t tip, b block, * any
export const FITS = { ace: ['*', 'kt', 'k'], setter: ['t', '*'], quick: ['*', 'kt'], lefty: ['kt', 'k'], elegant: ['k', '*'], tower: ['b', 'b'], i_cannon: ['k'], i_wall: ['b'], b_spark: ['k'], c_shadow: ['kt'] };
// how each player likes to celebrate her own point (clip names in motion.json)
export const CHEER = {
  ace: ['joy', 'excited', 'cheer1'], setter: ['heart', 'thumb', 'cheer3'], quick: ['cheer3', 'hop', 'excited'], lefty: ['wag', 'cheer1', 'thumb'], elegant: ['heart', 'cheer1', 'wag'], tower: ['muscle', 'rally', 'joy'], libero: ['excited', 'cheer3', 'hop'], xia: ['cheer1', 'hop', 'heart'], han: ['muscle', 'thumb'], tang: ['excited', 'wag', 'cheer3'],
  i_goggle: ['thumb', 'cheer1'], i_cannon: ['muscle', 'joy'], i_wall: ['wag', 'muscle'], i_violet: ['cheer1', 'joy'], i_wave: ['heart', 'cheer3'], i_giant: ['muscle', 'rally'], i_libero: ['hop', 'excited'],
  b_shadow: ['wag', 'thumb'], b_wave: ['heart', 'cheer1'], b_spark: ['excited', 'cheer3'], b_violet: ['wag', 'cheer1'], b_cannon: ['joy', 'muscle'], b_wall: ['rally', 'cheer1'], b_libero: ['hop', 'cheer3'],
  c_shadow: ['thumb', 'wag'], c_queen: ['wag', 'rally', 'cheer1'], c_giant: ['muscle', 'rally'], c_goggle: ['cheer1', 'thumb'], c_violet: ['joy', 'wag'], c_spark: ['excited', 'muscle'], c_libero: ['cheer3', 'hop'],
  t_chart:  ['thumb','cheer1','rally'],
  t_wake:   ['joy','rally','excited'],
  t_reef:   ['cheer1','thumb'],
  t_sail:   ['wag','cheer1'],
  t_rill:   ['cheer3','thumb'],
  t_bank:   ['hop','excited'],
  t_pearl:  ['thumb','rally','cheer3'],
  r_tempo:  ['wag','thumb'],
  r_brass:  ['excited','joy','muscle'],
  r_sync:   ['hop','cheer3'],
  r_echo:   ['thumb','cheer1'],
  r_swing:  ['cheer3','hop'],
  r_bass:   ['rally','thumb'],
  r_click:  ['excited','thumb','hop'],
  p_stem:   ['thumb','rally'],
  p_ridge:  ['cheer1','muscle','joy'],
  p_ash:    ['thumb','cheer3'],
  p_peak:   ['rally','muscle'],
  p_leaf:   ['heart','cheer1'],
  p_grove:  ['cheer1','rally'],
  p_moss:   ['thumb','cheer1'],
  f_lens:   ['thumb','cheer3'],
  f_dawn:   ['joy','wag','rally'],
  f_arc:    ['hop','joy'],
  f_glint:  ['rally','thumb'],
  f_prism:  ['cheer3','wag'],
  f_halo:   ['thumb','cheer1'],
  f_lux:    ['excited','hop','thumb'],
};
// how each player hangs in the air (degrees): bow = bends back, fold = folds through the ball, tuck = both heels up, split = scissor legs, lift = one knee up
export const FLAIR = {
  libero: { bow: 5, split: 19, fold: 7 }, i_libero: { bow: 8, tuck: 15 }, b_shadow: { bow: 9, lift: 21, fold: 11 },
  b_libero: { bow: 6, lift: 13 }, c_libero: { bow: 7, split: 16, tuck: 6 },
  ace: { bow: 13, fold: 12, tuck: 30 }, quick: { bow: 6, fold: 9, split: 25 }, lefty: { bow: 10, fold: 6, split: 13, tuck: 10 }, elegant: { bow: 14, fold: 5, lift: 34 }, tower: { bow: 3, fold: 9 }, setter: { bow: 4, lift: 18 }, xia: { bow: 11, fold: 6, lift: 22 }, han: { bow: 4, fold: 13, tuck: 6 }, tang: { bow: 8, split: 20, tuck: 12 },
  i_cannon: { bow: 17, fold: 16, tuck: 36 }, i_wall: { bow: 3, fold: 11 }, i_violet: { bow: 9, split: 18 }, i_wave: { bow: 9, lift: 28 }, i_giant: { bow: 4, fold: 8, tuck: 8 }, i_goggle: { lift: 16 },
  b_wave: { bow: 12, lift: 32 }, b_spark: { bow: 7, fold: 10, split: 30 }, b_violet: { bow: 12, split: 22, fold: 7 }, b_cannon: { bow: 13, tuck: 28, fold: 10 }, b_wall: { bow: 5, split: 12 },
  c_queen: { bow: 19, fold: 14, tuck: 24, lift: 0 }, c_giant: { bow: 5, fold: 12 }, c_goggle: { bow: 10, tuck: 20 }, c_violet: { bow: 12, split: 24, fold: 8 }, c_spark: { bow: 6, split: 20 }, c_shadow: { bow: 5, lift: 24 },
  t_chart:  { bow: 6, lift: 17, fold: 9 },
  t_wake:   { bow: 12, split: 17, fold: 13 },
  t_reef:   { bow: 4, tuck: 12, fold: 8 },
  t_sail:   { bow: 12, tuck: 18, split: 14 },
  t_rill:   { bow: 8, lift: 19, fold: 5 },
  t_bank:   { bow: 7, split: 23, fold: 9 },
  t_pearl:  { bow: 6, split: 21, tuck: 5 },
  r_tempo:  { bow: 10, lift: 13, fold: 10 },
  r_brass:  { bow: 15, tuck: 27, fold: 15 },
  r_sync:   { bow: 6, split: 28, fold: 7 },
  r_echo:   { bow: 9, tuck: 14, lift: 11 },
  r_swing:  { bow: 14, split: 26, fold: 11 },
  r_bass:   { bow: 4, fold: 10, tuck: 9 },
  r_click:  { bow: 7, split: 20, lift: 7 },
  p_stem:   { bow: 7, lift: 15, fold: 8 },
  p_ridge:  { bow: 14, tuck: 28, fold: 13 },
  p_ash:    { bow: 5, lift: 11, split: 8 },
  p_peak:   { bow: 17, fold: 16, tuck: 34 },
  p_leaf:   { bow: 10, lift: 24, fold: 8 },
  p_grove:  { bow: 4, fold: 13, split: 9 },
  p_moss:   { bow: 7, lift: 16, split: 12 },
  f_lens:   { bow: 8, lift: 19, tuck: 11 },
  f_dawn:   { bow: 12, fold: 12, split: 15 },
  f_arc:    { bow: 7, split: 27, fold: 6 },
  f_glint:  { bow: 14, tuck: 24, fold: 13 },
  f_prism:  { bow: 11, split: 20, fold: 10 },
  f_halo:   { bow: 6, fold: 10, lift: 12 },
  f_lux:    { bow: 9, split: 23, fold: 8 },
};
kin(CHEER, FLAIR);
