// What happens between the matches. t: title; p: four panels. fr: middle of the picture (metres) and how many metres of it are visible from top to bottom; who: k player, x place, yaw turned (degrees), s pose (signs.js), f face,
// at what she looks at; bg room; ink marks [name, whose head, ...]; say balloons (w whose, x/y 0..1); sfx big words.
export const STORIES = {
  open: { t: '開季第一天', p: [
    { bg: ['plain', '#ff9a6b'], fr: [.28, 1.66, .80], who: [{ k: 'ace', x: 0, yaw: 8, s: '0 up.u.fist hip n-5 p-3', f: 'roar' }], ink: [['focus', 0]], say: [{ w: 0, t: '今年一定\n要拿冠軍！', k: 'loud', x: .76, y: .36 }] },
    { bg: 'gym', fr: [-.26, 1.56, .72], who: [{ k: 'setter', x: 0, yaw: -10, s: '0 cn.a.fist hip t7 n3', f: 'smirk' }], say: [{ w: 0, t: '那先決定，\n誰要擦地板？', x: .25, y: .34 }] },
    { bg: ['plain', '#cfe6ef'], fr: [0, 1.52, .84], who: [{ k: 'ace', x: -.52, yaw: -40, s: '0 back back n-8 t-5', f: 'oh', at: [-3, 2.0, .6] }, { k: 'quick', x: .02, yaw: 14, s: '0 nape hip n-10', f: 'phew', at: [.6, 2.6, 1] }, { k: 'libero', x: .52, yaw: 42, s: '0 back back n4 t6', f: 'shy', at: [3, 1.2, .5] }], ink: [['sweat', 0, -1], ['sweat', 1, 1], ['sweat', 2, 1]], say: [{ t: '……', k: 'low', s: 1.7, x: .5, y: .13 }] },
    { bg: 'gym', fr: [.27, 1.64, .90], who: [{ k: 'tower', x: 0, yaw: 6, s: '0 crA crB n3', f: 'calm', t: 1.4 }], ink: [['shine', 0]], say: [{ w: 0, t: '我擦好了。', x: .77, y: .26 }, { t: '早上五點擦的', k: 'low', x: .77, y: .60 }] },
  ] },
  d1: { t: '猜猜看', p: [
    { bg: ['plain', '#ffd6e3'], fr: [.26, 1.52, .74], who: [{ k: 'tang', x: 0, yaw: 6, s: '0 fc.C.fist fc.C.fist p4 t6', f: 'grin' }], say: [{ w: 0, t: '猜猜看，\n糖在左手還右手？', x: .77, y: .30 }] },
    { bg: ['plain', '#bfe3d6'], fr: [-.28, 1.62, .88], who: [{ k: 'han', x: 0, yaw: -8, s: '0 crA crB n2', f: 'bored', t: 1.4 }], say: [{ w: 0, t: '都沒有。', x: .24, y: .32 }] },
    { bg: ['plain', '#ffd6e3'], fr: [.22, 1.56, .78], who: [{ k: 'tang', x: 0, yaw: 4, s: '0 fc.D.five fc.D.five p3 n3', f: 'shock', at: [0, 1.25, .8] }], ink: [['shock', 0], ['sweats', 0]], say: [{ w: 0, t: '騙人！\n真的沒有！', k: 'loud', x: .78, y: .34 }] },
    { bg: ['plain', '#bfe3d6'], fr: [-.24, 1.70, .72], who: [{ k: 'han', x: 0, yaw: -12, s: '0 mo.i.one hip t4', f: 'smirk' }], ink: [['candy', 0, 1.6, .9]], say: [{ w: 0, t: '很甜。', x: .22, y: .34 }] },
  ] },
  d2: { t: '全隊最快', p: [
    { bg: ['plain', '#ffe08a'], fr: [.24, 1.50, .80], who: [{ k: 'quick', x: 0, yaw: 22, s: '0 pump pump p10 n-6', f: 'yah' }], ink: [['speed', 0]], say: [{ w: 0, t: '吃飯、換衣服、熱身，\n三分鐘解決！', x: .73, y: .24, max: .52 }] },
    { bg: 'locker', fr: [-.26, 1.60, .72], who: [{ k: 'elegant', x: 0, yaw: -10, s: '0 ck.i.flat hip t6', f: 'warm' }], say: [{ w: 0, t: '小羽，\n今天休息。', x: .24, y: .34 }] },
    { bg: ['plain', '#dfe6f4'], fr: [0, 1.50, .74], who: [{ k: 'quick', x: 0, yaw: 0, s: '0 hang hang n6 p4', f: 'blank' }], ink: [['gloom', 0], ['sweat', 0, 1]] },
    { bg: 'locker', fr: [.02, 1.52, .78], who: [{ k: 'quick', x: -.30, yaw: 10, s: '0 hang hang n20 t16 p8', f: 'relief' }, { k: 'elegant', x: .34, yaw: -24, s: '0 mo.a.flat hip t5', f: 'laugh', at: [-.3, 1.5, .4] }], ink: [['zzz', 0]], say: [{ w: 1, t: '睡著也是第一名。', x: .72, y: .13, max: .6 }] },
  ] },
  d3: { t: '長高了沒', p: [
    { bg: 'locker', fr: [.02, 1.58, .92], who: [{ k: 'libero', x: -.28, yaw: 14, s: '0 tt.a.flat hip n-8', f: 'star', at: [.4, 1.85, .4] }, { k: 'tower', x: .34, yaw: -16, s: '0 hip hip n10', f: 'calm', at: [-.3, 1.5, .5] }], say: [{ w: 0, t: '我是不是\n長高了？', x: .15, y: .20, max: .4 }] },
    { bg: ['plain', '#d9e2f2'], fr: [.24, 1.72, .72], who: [{ k: 'tower', x: 0, yaw: 4, s: '0 fc.u.pinch hip n4', f: 'focus' }], say: [{ w: 0, t: '有。', x: .74, y: .22 }, { w: 0, t: '兩公釐。', x: .80, y: .62 }] },
    { bg: ['plain', '#ffe08a'], fr: [0, 1.62, .92], who: [{ k: 'libero', x: 0, yaw: 0, s: '0 up.T.five up.T.five n-10 p-4', f: 'haha' }], ink: [['rays', 0], ['shine', 0]], sfx: [{ t: '耶！', x: .17, y: .40, s: 50, r: -12 }] },
    { bg: 'locker', fr: [.02, 1.66, .88], who: [{ k: 'lefty', x: -.36, yaw: 20, s: '0 crA crB n2 t4', f: 'smirk', t: 1.4, at: [.4, 1.8, .4] }, { k: 'tower', x: .34, yaw: -14, s: '0 hip hip n4', f: 'calm' }], say: [{ w: 0, t: '真的嗎？', x: .15, y: .16 }, { w: 1, t: '是頭髮。', x: .85, y: .74 }] },
  ] },
  d4: { t: '海風', p: [
    { bg: 'street', fr: [.24, 1.56, .74], who: [{ k: 'xia', x: 0, yaw: 10, s: '0 er.c.cup hip t8 n-4', f: 'relief' }], say: [{ w: 0, t: '你聽，\n是海風的聲音。', x: .75, y: .28 }] },
    { bg: ['plain', '#bfe6f5'], fr: [-.24, 1.62, .72], who: [{ k: 'ace', x: 0, yaw: -8, s: '0 er.c.cup er.c.cup n6', f: 'focus' }], say: [{ w: 0, t: '真的耶……', x: .22, y: .30 }] },
    { bg: 'gym', fr: [.26, 1.62, .84], who: [{ k: 'setter', x: 0, yaw: 6, s: '0 up.u.one hip n-6', f: 'bored' }], say: [{ w: 0, t: '那是冷氣。', x: .74, y: .42 }] },
    { bg: ['plain', '#ffe9b0'], fr: [.02, 1.56, .78], who: [{ k: 'xia', x: -.30, yaw: 12, s: '0 ov.a.flat hip n-8', f: 'haha' }, { k: 'ace', x: .34, yaw: -8, s: '0 ey.c.flat ey.c.flat n12', f: 'shy' }], ink: [['sweat', 1, 1]], say: [{ w: 0, t: '冷氣也很舒服呀！', x: .30, y: .12, max: .6 }] },
  ] },
  d5: { t: '左手的弱點', p: [
    { bg: ['plain', '#e4d6fb'], fr: [.24, 1.66, .74], who: [{ k: 'lefty', x: 0, yaw: 8, s: '0 fc.U.five hip n4', f: 'cool' }], say: [{ w: 0, t: '我的左手，\n今天狀況很好。', x: .76, y: .30 }] },
    { bg: ['plain', '#c5ece8'], fr: [-.26, 1.56, .72], who: [{ k: 'setter', x: 0, yaw: -10, s: '0 ch.c.fist hip t6', f: 'smirk' }], say: [{ w: 0, t: '那來猜拳，\n輸的請飲料。', x: .24, y: .32 }] },
    { bg: ['plain', '#ffb79a'], fr: [.02, 1.54, .82], who: [{ k: 'lefty', x: -.40, yaw: 48, s: '0 fr.f.two hip p8', f: 'kiai', at: [.6, 1.5, .1] }, { k: 'setter', x: .44, yaw: -48, s: '0 fr.f.fist hip p8', f: 'grin', at: [-.6, 1.6, .1] }], ink: [['focus', 0]], sfx: [{ t: '猜！', x: .5, y: .22, s: 52, r: -6 }] },
    { bg: ['plain', '#dfe6f4'], fr: [.22, 1.62, .74], who: [{ k: 'lefty', x: 0, yaw: 6, s: '0 fc.U.two hip n14', f: 'bitter', at: [0, 1.2, .5] }], ink: [['gloom', 0]], say: [{ w: 0, t: '……右手\n比較會猜拳。', x: .77, y: .62 }] },
  ] },
  eve: { t: '冠軍戰前一晚', p: [
    { bg: 'night', fr: [.20, 1.46, .72], who: [{ k: 'libero', x: 0, yaw: 6, s: '0 ck.i.flat ck.i.flat n8', f: 'worry' }], say: [{ w: 0, t: '睡不著……', x: .77, y: .30 }] },
    { bg: 'night', fr: [.22, 1.60, .74], who: [{ k: 'elegant', x: 0, yaw: 6, s: '0 fc.u.one hip t6', f: 'warm' }], say: [{ w: 0, t: '數球吧，數到\n一百就睡著了。', x: .78, y: .30, max: .44 }] },
    { bg: 'night', fr: [0, 1.56, 1.16], who: [{ k: 'ace', x: -.58, yaw: 18, s: '0 rb.c.fist rb.c.fist p14 d.12 n-10', f: 'roar' }, { k: 'libero', x: 0, yaw: 0, s: '0 up.u.fist hip n-6', f: 'yah' }, { k: 'quick', x: .56, yaw: -18, s: '0 yes yes p10 n-8', f: 'kiai' }], ink: [['speed', 0]], say: [{ w: 0, t: '九十八！', k: 'loud', s: .8, x: .17, y: .13 }, { w: 2, t: '九十九！', k: 'loud', s: .8, x: .83, y: .13 }] },
    { bg: 'night', fr: [.22, 1.60, .72], who: [{ k: 'elegant', x: 0, yaw: 0, s: '0 hip hip n6', f: 'smug' }], ink: [['gloom', 0], ['vein', 0]], say: [{ w: 0, t: '是在\n心裡數。', x: .78, y: .34 }] },
  ] },
  cup: { t: '總冠軍', p: [
    { bg: ['plain', '#ffc832'], fr: [0, 1.74, .98], who: [{ k: 'ace', x: 0, yaw: 0, s: '0 up.T.fist up.T.fist n-8 p-5', f: 'haha' }], ink: [['rays', 0], ['shine', 0]], sfx: [{ t: '冠軍！', x: .20, y: .72, s: 43, r: -9 }] },
    { bg: 'gym', fr: [-.26, 1.56, .72], who: [{ k: 'setter', x: 0, yaw: -10, s: '0 cn.a.fist hip t7 n3', f: 'smirk' }], say: [{ w: 0, t: '那麼，\n誰要擦獎盃？', x: .25, y: .34 }] },
    { bg: ['plain', '#cfe6ef'], fr: [0, 1.54, .86], who: [{ k: 'ace', x: -.56, yaw: -30, s: '0 back back n-8', f: 'oh', at: [-3, 2, .6] }, { k: 'quick', x: 0, yaw: 10, s: '0 nape hip n-10', f: 'phew', at: [.6, 2.6, 1] }, { k: 'libero', x: .56, yaw: 40, s: '0 back back n4 t6', f: 'shy', at: [3, 1.2, .5] }], ink: [['sweat', 0, -1], ['sweat', 1, 1], ['sweat', 2, 1]], say: [{ t: '……', k: 'low', s: 1.7, x: .5, y: .13 }] },
    { bg: ['plain', '#ffe9a8'], fr: [.27, 1.64, .90], who: [{ k: 'tower', x: 0, yaw: 6, s: '0 crA crB n3', f: 'warm', t: 1.4 }], ink: [['shine', 0]], say: [{ w: 0, t: '我擦好了。', x: .77, y: .30 }] },
  ] },
  next: { t: '明年見', p: [
    { bg: ['plain', '#dfe6f4'], fr: [-.22, 1.60, .74], who: [{ k: 'ace', x: 0, yaw: -6, s: '0 hang hang n20 p6', f: 'bitter', at: [0, 1.0, .6] }], ink: [['gloom', 0]], say: [{ w: 0, t: '就差一點……', x: .23, y: .60 }] },
    { bg: 'locker', fr: [.24, 1.70, .74], who: [{ k: 'tower', x: 0, yaw: 4, s: '0 hip hip n6', f: 'calm' }], say: [{ w: 0, t: '先吃飯。', x: .76, y: .32 }] },
    { bg: ['plain', '#ffd6e3'], fr: [0, 1.54, .86], who: [{ k: 'tang', x: -.46, yaw: 12, s: '0 up.u.pinch hip t6', f: 'haha' }, { k: 'quick', x: .16, yaw: -20, s: '0 fc.x.flat fc.x.flat n-4', f: 'kiai', at: [-.5, 1.6, .3] }, { k: 'libero', x: .66, yaw: -26, s: '0 fr.p.flat fr.p.flat n-6', f: 'roar', at: [-.5, 1.6, .3] }], ink: [['candy', 0, -1.3, -1.6]], say: [{ w: 0, t: '吃糖也可以！', x: .20, y: .13, max: .5 }, { w: 1, t: '不行！', k: 'loud', s: .85, x: .74, y: .15 }] },
    { bg: ['plain', '#ff9a6b'], fr: [.24, 1.64, .80], who: [{ k: 'ace', x: 0, yaw: 6, s: '0 yes hip p5 n-4', f: 'burn' }], ink: [['focus', 0]], say: [{ w: 0, t: '明天早上五點，\n球場見！', k: 'loud', s: .85, x: .73, y: .34, max: .5 }] },
  ] },
};
