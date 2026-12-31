// What the players say to each other between the matches. Every scene has one thing it is about; the film (cinema.js) shows that very play.
// say: [who, words, how her hands go with it, her face, the other one's face, lens (optional)]; {act: 1} is where the play comes in.
// act: which moment of a rally to look for: w kill | stuff | dig | serve, by whom, and the seed where it was last found.
export const ACTIONS = {
  ask:   ['fl.D.soft hang.soft t-5 p5', 'fc.D.read hang.soft n-4 p2', 'fl.P.soft hang.soft t2'],
  own:   ['lo.n.soft hang.soft n6', 'ch.i.soft hang.soft n-2 p4', 'rb.P.soft hang.soft n3'],
  offer: ['rb.P.soft hang.soft w-5', 'fc.D.soft hang.soft w4 n-4', 'fl.D.soft hang.soft n1'],
  high:  ['fl.P.soft hang.soft p3', 'fh.i.read hang.soft n-7 w6', 'fc.P.soft hang.soft n1 w2'],
  two:   ['rb.P.soft hang.soft t4', 'fc.i.two hang.soft n-2 p3', 'fl.P.soft hang.soft n2'],
  line:  ['fl.P.soft hang.soft w-7', 'fr.p.read hang.soft w6 p6', 'fl.p.soft hang.soft w1 p2'],
  close: ['fl.P.soft lo.n.soft p4', 'fc.i.read fc.i.read n-3', 'fl.P.soft rb.P.soft n2'],
  short: ['fl.P.soft lo.n.soft p4', 'fc.d.soft hang.soft p7 n7', 'fl.d.soft hang.soft p2 n2'],
  call:  ['hang.soft hang.soft n5', 'bf.i.read hang.soft n-4 p6', 'fc.P.soft hang.soft p2'],
  promise:['fl.P.soft hang.soft p5', 'ct.i.fist hang.soft n-3 p2', 'rb.i.fist hang.soft n2'],
  shy:   ['hang.soft hang.soft n10', 'rb.i.soft hang.soft n6 t5', 'lo.n.soft hang.soft n-1 t1'],
  grin:  ['lo.n.soft hang.soft t-4', 'cu.i.soft hang.soft p7 t4', 'fl.P.soft hang.soft p3 t-1'],
  nod:   ['hang.soft rb.P.soft n-2', 'lo.n.soft rb.P.soft n9 p4', 'hang.soft lo.n.soft n-3 p1'],
};
export const WAITS = ['hang.soft lo.n.soft', 'lo.n.soft hang.soft', 'rb.P.soft hang.soft', 'fl.P.soft hang.soft'];


const BASE = ['setter', 'ace', 'quick', 'lefty', 'elegant', 'tower'], ACT = { act: 1 };
export const STORIES = {
  open: { t: '第一球給我', pair: ['ace', 'setter'], act: { w: 'kill', by: 'ace', opt: 'L', seed: 14, foe: 1 }, crowd: 1, say: [
    ['ace', '曜晴，第一球給我。', 'own', 'bold', 'think'], ['setter', '鐵壁兩個人都在等妳耶。', 'two', 'smirk', 'focus', 'over'], ['ace', '那就讓她們等。', 'grin', 'bold', 'oh', 'low'], ACT,
    ['setter', '下一球呢？也給妳？', 'ask', 'laugh', 'grin', 'two'], ['ace', '每一球都給我！', 'promise', 'haha', 'laugh', 'close'] ] },
  d1: { t: '背後交給我', pair: ['quick', 'libero'], act: { w: 'dig', by: 'libero', seed: 13, foe: 1 }, place: ['come'], say: [
    ['quick', '剛才那顆短球，我也衝過去了。', 'shy', 'worry', 'calm', 'two'], ['libero', '我聽見妳喊，才敢收手啊。', 'offer', 'warm', 'oh', 'over'], ['quick', '那後面交給妳？', 'short', 'focus', 'grin', 'low'], ACT,
    ['libero', '妳只管往前，我在妳背後。', 'own', 'bold', 'relief', 'close'] ] },
  d2: { t: '慢半拍', pair: ['han', 'tower'], act: { w: 'stuff', by: 'tower', seed: 27, foe: 1, six: ['setter', 'ace', 'tower', 'lefty', 'elegant', 'han'] }, crowd: 1, place: ['net'], say: [
    ['han', '她們一跑快攻，妳怎麼還蹲著？', 'ask', 'think', 'calm', 'two'], ['tower', '上次我跟著跳，球從旁邊飛走了。', 'line', 'bitter', 'focus', 'over'], ['tower', '這次，我等球離手。', 'close', 'bold', 'oh', 'low'], ACT,
    ['han', '……慢半拍，剛剛好。', 'nod', 'grin', 'warm', 'close'] ] },
  d3: { t: '左手這一側', pair: ['lefty', 'setter'], act: { w: 'kill', by: 'lefty', opt: 'R', seed: 7, foe: 1 }, place: ['walk2'], say: [
    ['lefty', '右邊那顆，可以再開一點嗎？', 'line', 'focus', 'think'], ['setter', '我怕太開，妳追不到。', 'short', 'worry', 'warm', 'over'], ['lefty', '多半步，才有直線。', 'offer', 'smirk', 'oh', 'low'], ACT,
    ['setter', '好。那個位置，以後都是妳的。', 'promise', 'warm', 'grin', 'close'] ] },
  d4: { t: '場邊的眼睛', pair: ['xia', 'ace'], act: { w: 'kill', by: 'xia', opt: 'L', seed: 8, foe: 1, six: ['setter', 'ace', 'quick', 'lefty', 'xia', 'tower'] }, crowd: 1, place: ['side'], say: [
    ['xia', '阿颯，她們的手又往裡收了。', 'close', 'focus', 'think', 'over'], ['ace', '難怪我一直看不到縫。', 'ask', 'oh', 'grin', 'close'], ['ace', '這球妳去打，換我在這裡看。', 'offer', 'warm', 'oh', 'low'], ACT,
    ['xia', '打……打下去了！', 'high', 'cheer', 'laugh', 'two'], ['ace', '板凳看得最清楚，對吧？', 'grin', 'grin', 'haha', 'close'] ] },
  d5: { t: '聽得見', pair: ['tang', 'elegant'], act: { w: 'kill', by: 'elegant', seed: 28, foe: 1, six: ['setter', 'ace', 'quick', 'tang', 'elegant', 'tower'] }, crowd: 1, place: ['come'], say: [
    ['tang', '我喊破喉嚨，妳聽得到嗎？', 'call', 'worry', 'warm', 'two'], ['elegant', '「後面空了！」連喊了兩次。', 'two', 'smirk', 'oh', 'over'], ['tang', '那妳還往前面打？', 'ask', 'think', 'grin', 'close'], ACT,
    ['elegant', '她們也聽到了呀。全往後退了。', 'grin', 'laugh', 'haha', 'low'] ] },
  eve: { t: '決賽前夜', pair: ['ace', 'setter'], act: { w: 'serve', by: 'ace', seed: 98, solo: 1 }, night: 1, quiet: 1, place: ['mid', 'mid'], say: [
    ['ace', '要是明天第一球就被攔下來呢？', 'shy', 'worry', 'calm', 'two'], ['setter', '開季那天，妳是怎麼說的？', 'ask', 'warm', 'think', 'over'], ['ace', '……「第一球給我。」', 'own', 'bold', 'warm', 'low'], ACT,
    ['setter', '那就再喊一次。第二球我也給妳。', 'two', 'bold', 'relief', 'close'] ] },
  cup: { t: '最後一球之後', pair: ['setter', 'ace'], all: 1, crowd: 1, place: ['ring'], say: [
    ['ace', '哨音都響了，我還在找下一球。', 'ask', 'laugh', 'grin', 'ring'], ['setter', '我也是，手都舉起來了。', 'high', 'laugh', 'warm', 'low'], ['ace', '曜晴，這次真的拿到了。', 'promise', 'relief', 'relief', 'close'], ['setter', '嗯。走，去抱抱大家！', 'call', 'grin', 'haha', 'ring'] ] },
  next: { t: '下一次開季', pair: ['ace', 'setter'], night: 1, place: ['leave'], say: [
    ['ace', '最後那球，換條線就好了。', 'shy', 'bitter', 'worry', 'back'], ['setter', '明天陪妳練。今天先冰敷。', 'offer', 'warm', 'relief', 'lead'], ['ace', '那下一季，第一球……', 'own', 'shy', 'smirk', 'close'], ['setter', '知道啦。給妳。', 'nod', 'grin', 'warm', 'over'] ] },
};
// Small things that happen after a match. What she answers decides who learns something from it.
const E = (t, pair, place, a, b, q, A, B) => ({ t, pair, place: [place], say: [a, b], ask: { q, a: [A, B] } });
export const EVENTS = {
  as1: E('加班到九點', ['ace', 'setter'], 'walk', ['ace', '我今天加班到九點，還想打球。', 'grin', 'smile', 'worry'], ['setter', '妳眼睛都快閉上了。', 'ask', 'worry', 'shy', 'over'], '曜晴怎麼回她？',
    { t: '陪她打二十球', w: '兩個人都多練到', say: ['setter', '二十球。多一球都不行。', 'two', 'smirk', 'cheer', 'low'], xp: { ace: 45, setter: 45 } }, { t: '叫她回去睡', w: '默契變好', say: ['setter', '回去睡。明天第一球還是妳的。', 'offer', 'warm', 'relief', 'close'], xp: { ace: 20, setter: 20 }, bond: { ace: 8 } }),
  as2: E('兩個便當', ['ace', 'setter'], 'come', ['ace', '妳的便當怎麼有兩個？', 'ask', 'think', 'calm', 'two'], ['setter', '一個是妳的。妳又忘了吃，對不對？', 'offer', 'smirk', 'shy', 'over'], '阿颯怎麼辦？',
    { t: '坐下來好好吃', w: '默契變好', say: ['ace', '……有滷蛋。妳是神嗎？', 'shy', 'relief', 'laugh', 'close'], xp: { ace: 20, setter: 20 }, bond: { ace: 8 } }, { t: '邊吃邊看比賽錄影', w: '曜晴學到比較多', say: ['ace', '妳看，她們這裡慢了半步！', 'line', 'focus', 'oh', 'low'], xp: { setter: 70, ace: 25 } }),
  lq1: E('護膝破了', ['quick', 'libero'], 'walk2', ['quick', '丁鈴，妳的護膝破了一個洞。', 'short', 'worry', 'oh'], ['libero', '這是我的勳章！', 'own', 'bold', 'laugh', 'low'], '小羽想怎麼做？',
    { t: '陪她再撲十球', w: '丁鈴學到比較多', say: ['quick', '那我來打，妳來撲！', 'call', 'cheer', 'cheer', 'low'], xp: { libero: 70, quick: 25 } }, { t: '幫她補起來', w: '默契變好', say: ['quick', '縫好了。上面多一隻小雞。', 'offer', 'smile', 'haha', 'close'], xp: { libero: 20, quick: 20 }, bond: { libero: 6, quick: 6 } }),
  lq2: E('電梯壞了', ['quick', 'libero'], 'come', ['quick', '公司電梯壞了，我用跑的上十二樓！', 'high', 'cheer', 'oh', 'two'], ['libero', '我也是！妳跑幾分鐘？', 'ask', 'grin', 'grin', 'over'], '然後呢？',
    { t: '現在比一場', w: '兩個人都多練到', say: ['quick', '輸的人明天請豆漿！', 'promise', 'smirk', 'bold', 'low'], xp: { quick: 45, libero: 45 } }, { t: '明天一起走樓梯', w: '默契變好', say: ['quick', '好啊，慢慢走，比較好聊天。', 'nod', 'smile', 'warm', 'close'], xp: { quick: 20, libero: 20 }, bond: { quick: 6, libero: 6 } }),
  th1: E('又撞到門框', ['tower', 'han'], 'net', ['tower', '我今天又撞到門框了。', 'shy', 'bitter', 'calm', 'two'], ['han', '妳也撞？我以為只有我。', 'own', 'oh', 'oh', 'over'], '高凝怎麼說？',
    { t: '一起練蹲低', w: '兩個人都多練到', say: ['tower', '蹲得低，跳得高。門框也撞不到。', 'nod', 'focus', 'grin', 'low'], xp: { tower: 45, han: 45 } }, { t: '叫總務把門加高', w: '默契變好', say: ['tower', '申請單我寫好了，妳也簽名。', 'offer', 'smirk', 'laugh', 'close'], xp: { tower: 20, han: 20 }, bond: { tower: 6, han: 6 } }),
  th2: E('差兩公分', ['han', 'tower'], 'net', ['han', '剛才那球，擦到我的指尖。', 'high', 'bitter', 'focus', 'two'], ['tower', '差兩公分。', 'close', 'calm', 'think', 'over'], '韓青想練什麼？',
    { t: '練跳更高', w: '韓青學到比較多', say: ['han', '那就再跳高兩公分。', 'promise', 'bold', 'grin', 'low'], xp: { han: 70, tower: 25 } }, { t: '練看她的肩膀', w: '高凝學到比較多', say: ['han', '妳當舉球員，我來猜。', 'line', 'focus', 'smirk', 'close'], xp: { tower: 70, han: 25 } }),
  te1: E('口袋裡的糖', ['tang', 'elegant'], 'come', ['tang', '曼曼，吃一顆？', 'offer', 'smile', 'warm', 'two'], ['elegant', '妳口袋裡到底有幾顆？', 'ask', 'smirk', 'laugh', 'over'], '唐果要怎麼回？',
    { t: '全部倒出來數', w: '默契變好', say: ['tang', '十七、十八……啊，有一顆是鈕扣。', 'two', 'oh', 'haha', 'close'], xp: { tang: 20, elegant: 20 }, bond: { tang: 6, elegant: 6 } }, { t: '吃一顆，再練一組', w: '兩個人都多練到', say: ['tang', '吃完就要跑喔！', 'call', 'cheer', 'grin', 'low'], xp: { tang: 45, elegant: 45 } }),
  te2: E('騙到隊友', ['tang', 'elegant'], 'walk', ['tang', '我剛才假動作，連妳都騙到了。', 'grin', 'smirk', 'calm'], ['elegant', '我是配合妳演的。', 'short', 'smile', 'oh', 'over'], '唐果不服氣……',
    { t: '再騙她一次', w: '唐果學到比較多', say: ['tang', '看好囉，這次是真的！……騙妳的。', 'high', 'wink', 'laugh', 'low'], xp: { tang: 70, elegant: 25 } }, { t: '請她教斜線', w: '蘇曼學到比較多', say: ['tang', '那妳教我那個小斜線。', 'line', 'think', 'warm', 'close'], xp: { elegant: 70, tang: 25 } }),
  xl1: E('左手寫字', ['xia', 'lefty'], 'walk2', ['xia', '知夏，妳寫字也用左手？', 'ask', 'oh', 'smile'], ['lefty', '嗯。報表常常被我抹花。', 'shy', 'shy', 'laugh', 'over'], '以安想……',
    { t: '試試左手發球', w: '以安學到比較多', say: ['xia', '哇，飛到二樓去了！', 'high', 'shock', 'laugh', 'low'], xp: { xia: 70, lefty: 25 } }, { t: '幫她重寫報表', w: '默契變好', say: ['xia', '妳唸，我寫。寫完去吃冰。', 'offer', 'warm', 'relief', 'close'], xp: { xia: 20, lefty: 20 }, bond: { xia: 6, lefty: 6 } }),
  xl2: E('腿好癢', ['xia', 'lefty'], 'side', ['xia', '今天坐了一整場，腿好癢。', 'shy', 'worry', 'calm', 'over'], ['lefty', '我看妳在場邊跳了一整場。', 'two', 'smirk', 'shy', 'close'], '知夏怎麼說？',
    { t: '現在就發十球', w: '兩個人都多練到', say: ['lefty', '發過來。我每一顆都接。', 'call', 'bold', 'cheer', 'low'], xp: { xia: 45, lefty: 45 } }, { t: '明天去跟教練說', w: '默契變好', say: ['lefty', '下一場，讓她先發。我去說。', 'promise', 'focus', 'relief', 'close'], xp: { xia: 20, lefty: 20 }, bond: { xia: 6, lefty: 6 } }),
};
// for the shelf in the album: who is on the cover, four pictures
const BG = ['#ffd15c', '#8fd8e2', '#ff8a6b', '#a98bf5']; for (const k in STORIES) { const S = STORIES[k]; S.p = BG.map((c, i) => ({ bg: ['plain', c], who: (i === 3 ? S.pair : [S.pair[i % 2]]).map(k => ({ k })) })); }
