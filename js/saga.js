// The story of the season, told in the streets: eight company teams, ours is the last of them. Whoever wins takes the other one's place in the table.
// Seven chapters. In each: something is in the way (a street team), the next rival is met outside, and when she is ready she walks into the hall.
// Lines: [who, words, gesture, her face, the other one's face]. 'me' is whoever is being steered.

// where the people stand: [x, z, which way they look in degrees (0 = towards the lens)]
const P = (x, z, yaw = 0) => ({ at: [x, z], yaw });
export const HALL = [10, -5.0], OFFICE = [-31.5, -5.6], LIFT = [227.5, -8.6];

export const CHAPTERS = [
  { rival: 'iron', film: 'd1', t: '第八名', court: 'plaza', gate: { team: 'st_shop', ...P(-22, 14.5, 0), row: 1, goal: 'first', court: 'plaza' }, foe: { ...P(12, 13.6, 0), goal: 'first', tri: ['i_cannon', 'i_wall', 'i_goggle'] }, open: [],
    start: [['setter', '名次表貼出來了。我們第八名。', 'line', 'calm', 'think'], ['me', '總共有幾隊？', 'ask', 'think', 'calm'], ['setter', '八隊。', 'short', 'calm', 'oh'], ['quick', '那就是從最下面開始爬嘛！贏一場，就換坐她們的位子！', 'high', 'cheer', 'grin'], ['setter', '第七名是鐵壁鋼構。先去商店街找人練練手吧。', 'offer', 'warm', 'bold']],
    q1: '去商店街，找商店街聯隊練三對三', q2: '去球館廣場，會會鐵壁鋼構',
    gate1: [['s_ayu', '颶風的？聽說妳們今年排在最後面。', 'grin', 'smirk', 'worry'], ['me', '現在是。球季結束就不是了。', 'own', 'bold', 'oh'], ['s_mai', '有志氣！先跟我們打，輸的人買麵包。', 'promise', 'grin', 'smirk']],
    gate2: [['s_ayu', '哎喲，手都被打麻了。', 'short', 'laugh', 'grin'], ['s_hua', '對了，鐵壁的人剛才往球館廣場走。她們的手舉起來，像一面牆。', 'two', 'warm', 'focus']], gate3: [['s_mai', '沒關係，剛出爐的麵包先吃一個，再來！', 'offer', 'warm', 'shy']],
    foe1: [['i_cannon', '第八名也來練球？', 'grin', 'smirk', 'focus'], ['me', '來看看第七名長什麼樣子。', 'ask', 'smirk', 'oh'], ['i_wall', '……她膽子很大。', 'close', 'calm', 'grin'], ['i_cannon', '好啊，讓妳摸摸看牆有多硬。', 'promise', 'bold', 'bold']],
    foe2: [['i_cannon', '剛才那是熱身。球館見，我帶全隊來。', 'call', 'grin', 'bold'], ['me', '我們也是。', 'nod', 'bold', 'smirk']], foe3: [['i_cannon', '摸到了吧？牆就是這樣。', 'grin', 'smirk', 'bitter'], ['me', '摸到了。上面有縫。', 'close', 'focus', 'oh']],
    win: [['i_cannon', '第七名的椅子，坐起來有點硬喔。', 'offer', 'grin', 'laugh'], ['me', '沒關係，我們坐不久。', 'grin', 'smirk', 'oh']], lose: [['setter', '她們的牆，我托球的時候也看呆了。', 'shy', 'bitter', 'worry'], ['me', '再練。練到牆會怕我們。', 'own', 'bold', 'warm']] },
  { rival: 'bolt', film: 'd2', t: '看不見的快攻', court: 'park', gate: { team: 'st_park', ...P(-50, 3.7, 0), row: 1, goal: 'dig', court: 'park' }, foe: { ...P(-51.6, 27, 20), goal: 'first', tri: ['b_wave', 'b_spark', 'b_shadow'] }, open: ['park'],
    start: [['quick', '第七名！我們是第七名了！', 'high', 'cheer', 'laugh'], ['setter', '下一隊是閃電宅配。她們的快攻，連送貨的都追不上。', 'ask', 'think', 'think'], ['me', '那要先會接。哪裡有接球最厲害的人？', 'short', 'focus', 'calm'], ['setter', '公園的晨練隊。早上六點，風雨無阻。', 'line', 'smirk', 'oh']],
    q1: '去公園門口，向公園晨練隊請教接球', q2: '去公園草地，會會閃電宅配',
    gate1: [['s_mei', '妹妹，門口不要擋路喔，我們要打球。', 'offer', 'smile', 'oh'], ['me', '阿姨，可以教我們接球嗎？', 'ask', 'warm', 'smile'], ['s_chun', '教是不會教啦。打一場，妳自己看。', 'grin', 'laugh', 'grin']],
    gate2: [['s_yue', '不錯不錯，膝蓋有彎下去。', 'nod', 'warm', 'smile'], ['s_mei', '草地那邊有一群送貨的，跑得比狗還快。妳們去跟她們玩。', 'line', 'grin', 'laugh']], gate3: [['s_chun', '腳不要黏在地上。明天六點再來，今天也可以。', 'short', 'warm', 'shy']],
    foe1: [['b_wave', '簽收一下，這是妳們的第七名。', 'offer', 'smile', 'think'], ['b_spark', '她們看得到我的球嗎？上一隊都看不到。', 'grin', 'smirk', 'focus'], ['me', '看不到也沒關係。球總要落地的。', 'own', 'bold', 'oh'], ['b_wave', '那就看妳們追不追得上了。', 'call', 'grin', 'bold']],
    foe2: [['b_spark', '她……她接到了耶。', 'two', 'shock', 'grin'], ['b_wave', '那是平信。球館裡我們寄快遞。', 'promise', 'smirk', 'bold']], foe3: [['b_spark', '看吧，咻一下就過去了！', 'high', 'laugh', 'bitter'], ['b_wave', '球館見。記得早點出門，不然會遲到。', 'grin', 'smile', 'focus']],
    win: [['b_wave', '包裹送達。第六名，請簽收。', 'offer', 'warm', 'laugh'], ['quick', '我來簽！我字很漂亮！', 'high', 'cheer', 'haha']], lose: [['quick', '她們好快……比我還快一點點。', 'shy', 'worry', 'warm'], ['me', '一點點而已。今天就把它追回來。', 'close', 'bold', 'grin']] },
  { rival: 'tide', film: 'd3', t: '後面還有人', court: 'river', gate: { team: 'st_run', ...P(-22, 47.4, 0), row: 1, goal: 'kill', court: 'river' }, foe: { ...P(-19.8, 64, 0), goal: 'first', tri: ['t_wake', 't_sail', 't_chart'] }, open: ['park', 'river'],
    start: [['setter', '碧潮海運。她們會從後排起跳，妳以為沒人了，後面還有人。', 'two', 'think', 'oh'], ['quick', '那我們要打得又快又準，不給她們時間！', 'high', 'bold', 'grin'], ['me', '去河堤。那邊有一群從來不停下來的人。', 'line', 'focus', 'calm']],
    q1: '穿過商店街到河堤，挑戰河堤慢跑團', q2: '到河堤草地，會會碧潮海運',
    gate1: [['s_feng', '呼、呼……妳們要過？跟得上再說！', 'call', 'laugh', 'oh'], ['s_lan', '她的意思是，打一場。我們跑步的時候剛好缺對手。', 'offer', 'calm', 'grin']],
    gate2: [['s_qing', '好久沒有追不到的球了！', 'high', 'cheer', 'laugh'], ['s_lan', '下面那個球場，碧潮的人每天來聽水聲。去吧。', 'line', 'warm', 'focus']], gate3: [['s_feng', '扣在邊線上，我就追不到。……啊，我說出來了。', 'grin', 'oh', 'smirk']],
    foe1: [['t_wake', '潮水退了，才看得到石頭。', 'own', 'calm', 'think'], ['quick', '她在說什麼？', 'ask', 'oh', 'think'], ['t_sail', '她說妳們的弱點，等一下就看得到了。', 'offer', 'smirk', 'oh'], ['me', '那妳們要小心，我們是漲上來的。', 'promise', 'smirk', 'bold']],
    foe2: [['t_wake', '……好大的浪。', 'short', 'oh', 'grin'], ['t_wake', '球館裡，我會站到最後面去。妳們要記得看。', 'line', 'bold', 'focus']], foe3: [['t_wake', '看到石頭了。妳們的後面，是空的。', 'line', 'smirk', 'bitter'], ['me', '謝謝。我們會把它補起來。', 'nod', 'focus', 'oh']],
    win: [['t_wake', '漲得真快。第五名是妳們的了。', 'offer', 'warm', 'grin'], ['me', '還沒漲完。', 'own', 'smirk', 'laugh']], lose: [['setter', '每次我們以為結束了，後面就跳起來一個。', 'two', 'bitter', 'worry'], ['me', '那就看到最後一個人為止。', 'close', 'focus', 'warm']] },
  { rival: 'beat', film: 'd4', t: '聽拍子', court: 'roof', gate: { team: 'st_work', at: [240, -9.6], yaw: 0, row: 1, goal: 'tip', court: 'roof' }, foe: { at: [229.6, 13.6], yaw: 60, goal: 'first', tri: ['r_tempo', 'r_swing', 'r_brass'] }, open: ['park', 'river', 'roof'],
    start: [['setter', '節拍音響今天在我們公司裝喇叭。', 'ask', 'calm', 'oh'], ['quick', '第四名自己送上門？', 'high', 'grin', 'smirk'], ['setter', '她們在天台試音。不過中午的天台，是總務課的地盤。', 'line', 'smirk', 'worry'], ['me', '坐電梯上去。', 'short', 'bold', 'calm']],
    q1: '進公司搭電梯，上天台找總務課聯隊', q2: '在天台會會節拍音響',
    gate1: [['s_ru', '天台中午是我們的。申請單寫了嗎？', 'ask', 'calm', 'worry'], ['me', '沒有耶。可以用打的嗎？', 'grin', 'shy', 'smirk'], ['s_dan', '可以。課長，我批准了。', 'high', 'grin', 'laugh'], ['s_ru', '……輸的人要換影印機的墨水。', 'promise', 'smirk', 'oh']],
    gate2: [['s_ru', '墨水我會換。天台以後妳們也可以用。', 'nod', 'warm', 'smile'], ['s_ke', '那邊的喇叭很吵，順便幫我們叫她們小聲一點。', 'line', 'calm', 'grin']], gate3: [['s_dan', '墨水在四樓，黑色和藍色都要喔！', 'grin', 'laugh', 'shy']],
    foe1: [['r_tempo', '咚、咚、噹。妳走路的拍子不太齊。', 'two', 'smirk', 'think'], ['me', '妳一邊裝喇叭，一邊聽人家走路？', 'ask', 'oh', 'grin'], ['r_tempo', '我也一邊聽妳們托球。慢半拍，我就直接點過去。', 'close', 'smirk', 'focus'], ['r_swing', '來一段？音樂我放好了！', 'high', 'cheer', 'bold']],
    foe2: [['r_tempo', '妳把我的拍子打亂了。', 'short', 'oh', 'grin'], ['r_tempo', '球館見。我會換一首妳沒聽過的。', 'promise', 'smirk', 'bold']], foe3: [['r_swing', '最後那顆，妳等的是重拍對不對？', 'ask', 'grin', 'bitter'], ['r_tempo', '下次聽空的地方。球在那裡。', 'offer', 'warm', 'think']],
    win: [['r_tempo', '噹。……這是第四名的聲音。', 'offer', 'warm', 'smile'], ['me', '好像還可以再高一點。', 'high', 'grin', 'laugh']], lose: [['setter', '她連托球都在騙人。我被騙了三次。', 'shy', 'bitter', 'warm'], ['me', '我四次。……下次看她的肩膀。', 'close', 'shy', 'laugh']] },
  { rival: 'pine', film: 'd5', t: '山上來的人', court: 'hill', gate: { team: 'st_slope', ...P(-53.4, -5.4, 0), row: 1, goal: 'tool', court: 'hill' }, foe: { ...P(-53.6, -17.6, 0), goal: 'first', tri: ['p_peak', 'p_ridge', 'p_stem'] }, open: ['park', 'river', 'roof', 'hill'],
    start: [['setter', '第三名，青岳林業。平常在山上，這個禮拜下來修坡道的樹。', 'line', 'calm', 'oh'], ['quick', '聽說她們的左手，把樹都打歪了。', 'two', 'worry', 'think'], ['me', '難怪要修。走，去坡道。', 'grin', 'smirk', 'laugh']],
    q1: '去坡道，找坡道宅配隊開路', q2: '去坡道球場，會會青岳林業',
    gate1: [['s_shan', '借過借過！今天還有八十箱！', 'call', 'focus', 'oh'], ['s_die', '她們是來打球的啦。', 'offer', 'smile', 'calm'], ['s_shan', '打球？那八十箱等一下！', 'high', 'cheer', 'laugh'], ['s_wen', '我們的手很高。妳們打得到外面去再說。', 'close', 'calm', 'focus']],
    gate2: [['s_shan', '好！打贏的可以過，還可以搬兩箱！', 'high', 'laugh', 'oh'], ['s_wen', '不用搬。上面球場有人在鋸樹，小心頭。', 'nod', 'warm', 'smile']], gate3: [['s_die', '往她的手指尖打，球就會飛出去。要偷偷用喔。', 'close', 'wink', 'smirk']],
    foe1: [['p_peak', '讓開一點。樹枝要掉下來了。', 'line', 'focus', 'oh'], ['me', '妳就是那個左手？', 'ask', 'think', 'calm'], ['p_peak', '它只會打直的。樹也是，人也是。', 'own', 'bold', 'focus'], ['p_ridge', '她沒有在嚇妳們喔，她真的只會打直的。', 'grin', 'laugh', 'grin']],
    foe2: [['p_peak', '……根很深嘛。', 'nod', 'smirk', 'grin'], ['p_peak', '球館見。那裡沒有風，我會打得更直。', 'promise', 'bold', 'bold']], foe3: [['p_ridge', '別難過，樹也是一年長一圈。', 'offer', 'warm', 'shy'], ['me', '我們一個禮拜長一圈。', 'own', 'bold', 'laugh']],
    win: [['p_peak', '第三名。上面風很大，站穩。', 'offer', 'warm', 'warm'], ['me', '嗯。我們根也很深。', 'nod', 'warm', 'smile']], lose: [['quick', '知道是直線，還是接不到……', 'shy', 'worry', 'calm'], ['setter', '知道就贏一半了。另一半去練。', 'offer', 'warm', 'bold']] },
  { rival: 'flare', film: 'eve', t: '海邊的光', court: 'beach', gate: { team: 'st_sand', ...P(50.4, .4, -90), row: 1, goal: 'first', court: 'beach' }, foe: { ...P(65, 13.0, 0), goal: 'first', tri: ['f_dawn', 'f_glint', 'f_lens'] }, open: ['park', 'river', 'roof', 'hill', 'beach'],
    start: [['setter', '第二名，極光光電。她們今天在海邊裝路燈。', 'line', 'calm', 'think'], ['me', '再贏兩場，就到頂了。', 'own', 'focus', 'focus'], ['quick', '海邊！……我是說，打球！', 'high', 'cheer', 'laugh'], ['setter', '沙灘上有三個人，到現在沒有輸過。先過她們那一關。', 'close', 'smirk', 'bold']],
    q1: '去海邊，挑戰沙灘高手', q2: '在沙灘會會極光光電',
    gate1: [['s_hai', '穿鞋子的？今天風很大喔。', 'grin', 'smirk', 'calm'], ['s_bo', '風、沙、太陽，都不會等妳站好。', 'own', 'calm', 'focus'], ['me', '那剛好。我們也不想等。', 'promise', 'bold', 'bold'], ['s_sha', '哈哈，我喜歡她！', 'high', 'laugh', 'grin']],
    gate2: [['s_hai', '……鞋子裡都是沙吧？', 'ask', 'laugh', 'shy'], ['me', '滿出來了。', 'short', 'laugh', 'haha'], ['s_bo', '這裡以後妳們隨時可以來。', 'offer', 'warm', 'smile']], gate3: [['s_sha', '沙灘上跳不高沒關係，看風往哪裡吹。', 'line', 'warm', 'think']],
    foe1: [['f_dawn', '站著別動。……好，現在妳在光裡了。', 'line', 'focus', 'oh'], ['me', '妳們裝燈都這樣跟人說話？', 'ask', 'oh', 'smile'], ['f_dawn', '我在找影子。妳們接球的時候，中間有一塊是暗的。', 'close', 'smirk', 'focus'], ['f_glint', '她會一直往那裡發喔。', 'offer', 'grin', 'worry']],
    foe2: [['f_dawn', '影子不見了。', 'short', 'oh', 'grin'], ['f_dawn', '球館的燈是我們公司裝的。那裡每一個角落我都知道。', 'own', 'smirk', 'bold']], foe3: [['f_glint', '兩個人中間那顆，誰都沒動。', 'two', 'grin', 'bitter'], ['me', '下次我會喊。', 'call', 'bold', 'warm']],
    win: [['f_dawn', '好亮。第二名借妳們站一下。', 'offer', 'warm', 'laugh'], ['me', '一下就好。前面還有一個。', 'own', 'bold', 'grin']], lose: [['setter', '我們都以為對方會接。', 'shy', 'bitter', 'worry'], ['quick', '下次我先喊。妳來補第二球。', 'offer', 'focus', 'warm']] },
  { rival: 'crown', film: 'cup', t: '王座', court: 'plaza', final: 1, gate: null, foe: { ...P(12, 13.6, 0), goal: 'first', tri: ['c_queen', 'c_shadow', 'c_violet'] }, open: ['park', 'river', 'roof', 'hill', 'beach'],
    start: [['setter', '名次表上，我們上面只剩一隊了。', 'line', 'warm', 'focus'], ['quick', '王座電機。三連霸。', 'short', 'worry', 'think'], ['me', '三次了。該換人坐了。', 'own', 'bold', 'oh'], ['setter', '她們在球館廣場。好像在等我們。', 'close', 'focus', 'bold']],
    q2: '去球館廣場，見王座電機的趙凰',
    foe1: [['c_queen', '第八名的隊伍，走到這裡了。', 'own', 'calm', 'focus'], ['me', '走過來的，沒有坐車。', 'grin', 'smirk', 'oh'], ['c_queen', '妳們每一場比賽，我都看過。每一球。', 'line', 'calm', 'think'], ['me', '那這一球妳還沒看過。', 'promise', 'bold', 'bold']],
    foe2: [['c_shadow', '……沒看過。', 'short', 'oh', 'grin'], ['c_queen', '很好。球館裡，讓我多看幾球。', 'offer', 'smirk', 'bold']], foe3: [['c_queen', '剛才那三球，都是妳上禮拜打過的。', 'two', 'calm', 'bitter'], ['me', '……記住了。每一球都要換。', 'nod', 'focus', 'smirk']],
    win: [['c_queen', '這張椅子，坐久了其實很冷。', 'own', 'warm', 'oh'], ['me', '那妳們明年再來搶。我們會坐熱它。', 'offer', 'warm', 'grin'], ['c_queen', '一定來。', 'promise', 'smirk', 'laugh']], lose: [['setter', '她連妳下一球要打哪裡都知道。', 'shy', 'worry', 'think'], ['me', '那就打我自己都不知道的。', 'grin', 'smirk', 'laugh']] },
];
export const AFTER = [['setter', '第一名耶。然後呢？', 'ask', 'laugh', 'grin'], ['me', '然後大家都會來找我們打球啊。', 'grin', 'laugh', 'cheer'], ['quick', '太好了！現在就走！', 'high', 'cheer', 'laugh']];

// what the street teams say once they are friends: before, when we win, when they win; and what they like to play
export const AGAIN = {
  st_shop: { ...P(-20.4, 26, 90), goals: ['first', 'kill', 'one'], a: ['s_ayu', '今天的魚很新鮮，我的手也是。來？'], w: ['s_hua', '這束花送妳們，贏的人拿。'], l: ['s_mai', '麵包我請，下次換妳們請！'], chase: 0 },
  st_park: { ...P(-49.6, 33, 0), goals: ['dig', 'first', 'tip'], a: ['s_mei', '妹妹又來啦？膝蓋記得彎喔。'], w: ['s_yue', '進步了進步了，明天六點來跑步！'], l: ['s_chun', '年輕人要多吃飯。'], chase: 0 },
  st_run: { ...P(4, 53.4, 90), goals: ['first', 'kill', 'dig'], a: ['s_feng', '抓到妳了！打一場再走！'], w: ['s_qing', '呼……好爽快！再跑兩圈！'], l: ['s_lan', '妳們腳步慢了，跟我們跑一個禮拜吧。'], chase: 1 },
  st_work: { at: [246, 15.4], yaw: -60, goals: ['tip', 'one', 'first'], a: ['s_ru', '午休還有二十分鐘。夠打一場。'], w: ['s_ke', '……下午的報表，手會抖。'], l: ['s_dan', '贏了！影印機的墨水就拜託妳們啦！'], chase: 0 },
  st_slope: { ...P(-53.4, -22, 0), goals: ['tool', 'first', 'block'], a: ['s_shan', '站住！包裹要簽收！……騙妳的，來打球！'], w: ['s_wen', '好球。箱子比妳們好搬。'], l: ['s_die', '樓梯多爬幾次，就跳得高囉！'], chase: 1 },
  st_sand: { ...P(61, 48, -40), goals: ['first', 'block', 'tip'], a: ['s_hai', '今天的風很難，來不來？'], w: ['s_sha', '可惡，再來一次再來一次！'], l: ['s_bo', '沙子不會騙人。站穩了再跳。'], chase: 0 },
};
export const GOALS_OF = { plaza: ['first', 'kill', 'block'], park: ['dig', 'first'], river: ['kill', 'first'], roof: ['tip', 'first'], hill: ['tool', 'block'], beach: ['first', 'one'] };
// rivals who have lost once come back outside, stronger: where they hang about
export const PROWL = { iron: P(33.4, 34, -90), bolt: P(-43, 1.4, 90), tide: P(-34, 53.2, 90), beat: P(-22, 40, 0), pine: P(-51.6, 43.6, 0), flare: P(58.6, 24, 60), crown: P(16.1, 13.6, -25) };

// ---------- the friends: where she is today, what she says, what one can answer ----------
const T = (k, at, yaw, lines, q, A, B) => ({ k, at, yaw, lines, q, a: [A, B] });
const X = (t, w, say, xp, bond) => ({ t, w, say, xp, bond });
export const FRIENDS = [
  [T('libero', [15.6, 10.2], 20, [['libero', '新人！接球一百下，我已經接到第九十八下了！', 'high', 'cheer', 'oh']], '丁鈴還差兩下……', X('陪她練最後兩球', '丁鈴學到比較多', ['libero', '九十九……一百！啊，好像多了一顆。', 'grin', 'laugh', 'haha'], { libero: 60 }), X('先喝口水', '默契變好', ['libero', '好……我喝完還要再一百下。', 'shy', 'smile', 'warm'], { libero: 20 }, { libero: 8 })),
   T('elegant', [-18.6, 34.4], -60, [['elegant', '這家茶館的窗戶，看得到整條街的人走路。', 'own', 'warm', 'calm'], ['elegant', '看腳就知道她要往哪邊轉。', 'line', 'smirk', 'think']], '蘇曼想教大家看人……', X('一起猜路人往左還是往右', '兩個人都多練到', ['elegant', '左轉、左轉、直走。……妳很有天分嘛。', 'two', 'smirk', 'grin'], { elegant: 40, me: 40 }), X('先喝茶', '默契變好', ['elegant', '也好。看太久，眼睛會酸。', 'offer', 'warm', 'relief'], { elegant: 20 }, { elegant: 8 }))],
  [T('tower', [-34.6, -4.4], 30, [['tower', '電梯門只有兩百公分。', 'high', 'bitter', 'oh'], ['tower', '我一百九。可是我跳起來就不行。', 'close', 'calm', 'laugh']], '高凝為什麼要在電梯裡跳？', X('問她在練什麼', '高凝學到比較多', ['tower', '原地起跳。攔網沒有地方助跑。', 'high', 'focus', 'think'], { tower: 60 }), X('叫她走樓梯', '默契變好', ['tower', '也對。樓梯天花板比較高。', 'nod', 'smile', 'smile'], { tower: 20 }, { tower: 8 })),
   T('tang', [-47.4, 13.4], -30, [['tang', '噓。我在騙那隻鴿子。', 'close', 'smirk', 'oh'], ['tang', '手往左，牠就往右飛。跟攔網的人一樣！', 'two', 'wink', 'grin']], '要不要一起騙鴿子？', X('試試看', '兩個人都多練到', ['tang', '哈哈，牠看穿妳了！', 'high', 'laugh', 'shy'], { tang: 40, me: 40 }), X('拿麵包給鴿子', '默契變好', ['tang', '牠現在比較喜歡妳了。', 'shy', 'worry', 'laugh'], { tang: 20 }, { tang: 8 }))],
  [T('lefty', [-26.0, 53.4], 90, [['lefty', '河面的風一直變。我在看樹葉。', 'line', 'calm', 'think'], ['lefty', '拐彎的球，也是被風推的。', 'offer', 'smile', 'oh']], '葉知夏把球遞過來。', X('打一顆給她看', '兩個人都多練到', ['lefty', '手腕再晚一點。……對，就是那裡。', 'close', 'warm', 'grin'], { lefty: 40, me: 40 }), X('坐下來看河', '默契變好', ['lefty', '嗯。這樣也很好。', 'nod', 'warm', 'relief'], { lefty: 20 }, { lefty: 8 })),
   T('han', [-6.6, 13.2], 60, [['han', '有人說我站在門口，像門。', 'own', 'calm', 'oh'], ['me', '那是稱讚吧？', 'ask', 'grin', 'think']], '韓青想了一下。', X('陪她練關門', '韓青學到比較多', ['han', '關上了。過不去吧？', 'two', 'smirk', 'laugh'], { han: 60 }), X('稱讚她是最好的門', '默契變好', ['han', '……我會站穩的。', 'nod', 'warm', 'smile'], { han: 20 }, { han: 8 }))],
  [T('xia', [-28.6, -4.2], -20, [['xia', '總機又打錯了，今天第六通找牙醫的。', 'ask', 'laugh', 'grin'], ['xia', '我都說：這裡只會打球，不會拔牙。', 'grin', 'wink', 'haha']], '夏以安午休只剩十分鐘。', X('發十顆球再回去', '夏以安學到比較多', ['xia', '十顆都過網了！我要去接電話了！', 'high', 'cheer', 'laugh'], { xia: 60 }), X('替她買午餐', '默契變好', ['xia', '有滷蛋的那種？妳太好了吧！', 'offer', 'cheer', 'warm'], { xia: 20 }, { xia: 8 })),
   T('libero', [251, 7.2], -90, [['libero', '從天台看，大家都變好小。', 'line', 'oh', 'smile'], ['libero', '可是球一樣大喔！', 'high', 'cheer', 'laugh']], '丁鈴靠在欄杆旁邊。', X('在天台撲兩球', '丁鈴學到比較多', ['libero', '地板好燙！可是我接到了！', 'call', 'laugh', 'haha'], { libero: 60 }), X('一起找自己的家', '默契變好', ['libero', '紅色屋頂那間！啊，有三間紅色的。', 'two', 'think', 'laugh'], { libero: 20 }, { libero: 8 }))],
  [T('elegant', [-51.6, -26.6], 160, [['elegant', '這些階梯，我數過，二十二階。', 'line', 'calm', 'oh'], ['elegant', '第十九階的時候，腿會開始說謊。', 'own', 'smirk', 'laugh']], '蘇曼看著樓梯。', X('比誰先到上面', '兩個人都多練到', ['elegant', '呼……下次我要穿平底鞋。', 'shy', 'laugh', 'laugh'], { elegant: 40, me: 40 }), X('慢慢走上去', '默契變好', ['elegant', '上面看得到海。妳看。', 'line', 'warm', 'relief'], { elegant: 20 }, { elegant: 8 })),
   T('tower', [-56.6, 41], 60, [['tower', '小朋友問我，是不是樹。', 'ask', 'think', 'oh'], ['me', '妳怎麼回答？', 'short', 'grin', 'calm'], ['tower', '我說，是會打球的樹。', 'high', 'smirk', 'laugh']], '高凝今天心情很好。', X('讓她練高點', '高凝學到比較多', ['tower', '最高的地方，沒有人。', 'high', 'bold', 'oh'], { tower: 60 }), X('陪小朋友玩', '默契變好', ['tower', '他們爬到我背上了。', 'shy', 'laugh', 'haha'], { tower: 20 }, { tower: 8 }))],
  [T('tang', [68.4, -3.6], 0, [['tang', '芒果冰和紅豆冰，妳選一個。', 'two', 'smile', 'think'], ['tang', '不管妳選哪個，我都會說沒有了。', 'grin', 'wink', 'oh']], '唐果的眼睛在笑。', X('看她的眼睛再選', '唐果學到比較多', ['tang', '欸？妳怎麼知道芒果還有！', 'high', 'shock', 'laugh'], { tang: 60 }), X('兩個都要', '默契變好', ['tang', '……這招我沒想過。', 'shy', 'laugh', 'grin'], { tang: 20 }, { tang: 8 })),
   T('han', [57.4, 45], 60, [['han', '海浪打過來，我就擋。', 'two', 'focus', 'oh'], ['han', '擋不住。可是一直擋，腳就會很穩。', 'own', 'calm', 'think']], '韓青的褲子都濕了。', X('一起站著守', '兩個人都多練到', ['han', '妳倒了。我沒有。', 'short', 'smirk', 'laugh'], { han: 40, me: 40 }), X('拿毛巾給她', '默契變好', ['han', '謝謝。……鹹鹹的。', 'nod', 'warm', 'smile'], { han: 20 }, { han: 8 }))],
  [T('lefty', [4.4, -3.8], 10, [['lefty', '下一場就是王座了。我的字又抹花了。', 'shy', 'worry', 'calm'], ['lefty', '每次緊張，左手都會出汗。', 'close', 'shy', 'warm']], '葉知夏把手藏到背後。', X('跟她傳一百球', '葉知夏學到比較多', ['lefty', '一百。……手乾了。', 'nod', 'relief', 'smile'], { lefty: 60 }), X('跟她擊掌', '默契變好', ['lefty', '妳的手也都是汗嘛。', 'high', 'laugh', 'haha'], { lefty: 20 }, { lefty: 8 })),
   T('xia', [-20.0, 9.4], -20, [['xia', '花店老闆說，贏了要送我們一整桶花。', 'high', 'cheer', 'oh'], ['xia', '桶子也送喔！', 'two', 'laugh', 'laugh']], '夏以安已經在想要放在什麼地方了。', X('先去練發球', '夏以安學到比較多', ['xia', '好！一桶花，我用十個發球直接得分來換！', 'promise', 'bold', 'grin'], { xia: 60 }), X('一起想要放在什麼地方', '默契變好', ['xia', '放在更衣室，每個櫃子一朵。', 'offer', 'warm', 'smile'], { xia: 20 }, { xia: 8 }))],
];
// ---------- the company: one small matter in each chapter, at the front door ----------
const W = (k, team, lines, q, A, B) => ({ k, team, lines, q, a: [A, B] });
export const WORK = [
  W('s_ru', 'st_work', [['s_ru', '社團經費的申請表，三天前就該交了。', 'ask', 'calm', 'shy']], '怎麼辦？', { t: '現在就寫', w: '經費 +60 萬', say: ['s_ru', '字很醜，但是有寫完。蓋章。', 'nod', 'smirk', 'relief'], cash: 60 }, { t: '請她來看比賽', w: '經費 +30 萬，三人經驗 +25', say: ['s_ru', '……好吧，我去看看錢花在哪裡。', 'offer', 'warm', 'grin'], cash: 30, us: 25 }),
  W('s_dan', 'st_work', [['s_dan', '倉庫有二十箱要搬到四樓，電梯在保養。', 'line', 'worry', 'oh']], '要一起搬嗎？', { t: '當作練腿力', w: '三人經驗 +45', say: ['s_dan', '妳們是用跳的上去的？', 'two', 'shock', 'laugh'], us: 45 }, { t: '找大家一起搬', w: '經費 +50 萬', say: ['s_dan', '一個人兩箱，五分鐘就好了！這是加班費。', 'offer', 'cheer', 'smile'], cash: 50 }),
  W('s_ke', 'st_work', [['s_ke', '影印機又卡紙了。', 'short', 'bitter', 'think'], ['s_ke', '每個人都打它。沒有用。', 'own', 'calm', 'grin']], '要不要試試？', { t: '輕輕拍一下', w: '三人經驗 +40', say: ['s_ke', '……好了。力道剛剛好。', 'nod', 'oh', 'smirk'], us: 40 }, { t: '叫人來修', w: '經費 +50 萬', say: ['s_ke', '早就該這樣。省下來的錢給妳們。', 'offer', 'warm', 'smile'], cash: 50 }),
  W('s_ru', 'st_work', [['s_ru', '公司想拍一張宣傳照，要妳們穿球衣。', 'offer', 'calm', 'oh']], '要拍什麼樣的？', { t: '跳起來扣球的', w: '經費 +70 萬', say: ['s_ru', '總經理說，要放大貼在大廳。', 'high', 'smirk', 'laugh'], cash: 70 }, { t: '大家擠在一起的', w: '全隊默契變好', say: ['s_ru', '有兩個人閉眼睛。……就用這張吧。', 'nod', 'warm', 'haha'], team: 4 }),
  W('s_dan', 'st_work', [['s_dan', '業務部要比桌球，還差一個人！', 'call', 'cheer', 'oh']], '去嗎？', { t: '去！用扣球的方式打', w: '三人經驗 +50', say: ['s_dan', '球在天花板的燈裡面……', 'high', 'shock', 'shy'], us: 50 }, { t: '在旁邊加油', w: '經費 +60 萬', say: ['s_dan', '贏了！獎金分妳們一半！', 'offer', 'cheer', 'cheer'], cash: 60 }),
  W('s_ke', 'st_work', [['s_ke', '大家在休息室貼了一張紙。', 'line', 'calm', 'think'], ['s_ke', '寫著：第八名到第三名，一共爬了五層。', 'two', 'smirk', 'smile']], '要在紙上寫什麼？', { t: '「還有兩層」', w: '三人經驗 +55', say: ['s_ke', '字變漂亮了。', 'nod', 'warm', 'grin'], us: 55 }, { t: '「謝謝大家」', w: '全隊默契變好', say: ['s_ke', '……我去影印一百張。', 'short', 'warm', 'laugh'], team: 5 }),
  W('s_ru', 'st_work', [['s_ru', '決賽那天，全公司請假。', 'own', 'calm', 'oh'], ['me', '全公司？', 'ask', 'oh', 'smirk'], ['s_ru', '申請單我一個人批的。手很痠。', 'grin', 'smirk', 'laugh']], '要怎麼回答她？', { t: '「這個章不會白蓋」', w: '三人經驗 +60', say: ['s_ru', '那就好。加油棒我也申請了。', 'promise', 'warm', 'bold'], us: 60 }, { t: '「請坐第一排」', w: '經費 +80 萬', say: ['s_ru', '我早就劃好位子了。', 'nod', 'smirk', 'grin'], cash: 80 }),
];
// ---------- what can be found out about the next rival: three things in every chapter ----------
const I = (at, n, t) => ({ at, n, t });
export const INFO = [
  [I([21, 10.6], '名次公告', '鐵壁鋼構這一季，攔網得分是全聯盟第一。正面硬打，她們最開心。'), I([-25.6, 27.8], '書店的雜誌', '專訪石磊磊：「最怕什麼？怕球輕輕掉在我後面。」'), I([31.6, -5.2], '掉在椅子上的筆記', '鐵壁練習筆記：手舉高以後，收回來比較慢。往手指尖打，球會飛出界。')],
  [I([-25.4, 19.7], '麵包店的便條', '「閃電宅配：吐司二十條，三分鐘內要。」她們做什麼都快，等一下都不行。'), I([-45.6, 26.6], '樹下的戰術板', '畫著一條弧線，從舉球員背後繞過去。溫如玉會跑到妳沒看的那一邊。'), I([-67, 13.0], '飛進草叢的球', '球上寫著「雷恩熙專用」。快攻要一傳到位才打得出來。發球發準一點，她就跑不起來。')],
  [I([-32.6, 52.0], '長椅上的航海日誌', '「自由球員一接好，後排就起跳。」徐海棠喜歡從三米線後面打。'), I([-57, 61.4], '釣魚的水桶', '桶子上貼著碧潮的訓練表：後排防守一天三小時，網前十分鐘。'), I([13, 61.2], '留在草地的鞋印', '鞋印都在底線附近，前面一個也沒有。輕吊，她們要跑很遠。')],
  [I([-26.6, -5.0], '公司門口的音箱', '音箱放著岑之音錄的節拍。數到三的時候，她會停一下。那一下就是二次球。'), I([249.6, -15.6], '沒收的節拍器', '調在每分鐘八十八拍。快的球和慢的球，差剛好一倍。'), I([-19.0, 44.2], '海報', '節拍音響試聽會。背面有人寫：「看肩膀，不要看手。」')],
  [I([-51.4, -11.4], '鋸下來的樹枝', '切口又直又平。簡若松的扣球也一樣，十顆有八顆打直線。先守邊線。'), I([-55.0, -28.4], '樓梯上的便當', '便當袋寫著青岳林業。杜映竹把高球都給右邊，左邊比較少。'), I([-73.6, 14.8], '公園的木牌', '「請勿靠近，青岳林業施工。」後面的攔中會偷偷跟進來撿吊球。')],
  [I([58.4, 28.0], '路燈的圖紙', '每一盞燈的光圈都畫了出來。兩圈中間的暗處，打了一個勾。那是她們發球的地方。'), I([57.2, 58.6], '沙上的箭頭', '有長有短。梁明夏的發球看起來要出界，最後會突然掉下來。'), I([49.6, -5.0], '公車站的廣告', '極光光電：「我們照亮每一個角落。」接發球的時候，先喊出是誰的。')],
  [I([33.4, 20.0], '掉在路邊的錄影帶', '裡面全是我們的比賽。每一場，她們都看過。同一招不要連打兩次。'), I([-22.6, 24], '剪報', '趙凰：「我不看球，我看她上一次怎麼打。」換一條線，她就慢一步。'), I([-52, 38.4], '長椅上的書', '沈墨的書。書籤寫著：「肩膀往左，球往右。」她們會假裝要扣，看到最後再守。')],
];
// ---------- the first evening: how a new player gets to know her team. 'cap' is the captain, 'mate' the setter (or whoever comes along) ----------
export const HELLO = n => [['cap', `妳就是新來的${n}？`, 'ask', 'think', 'oh'], ['me', '是！請多多指教！', 'promise', 'bold', 'grin'], ['cap', '今年規則改了。有新人登錄的球隊，都要從第八順位打起。', 'line', 'calm', 'oh'], ['mate', '不管去年第幾名喔。所以，我們是因為妳才排到最後面的。', 'two', 'smirk', 'laugh'], ['me', '……那我會打回去的。一隊一隊打。', 'own', 'bold', 'smirk'], ['cap', '好。那就從今天開始。', 'nod', 'grin', 'bold']];
// the team that is the first one in the book, when it stands in the way instead of being ours
export const GALE = { start: [['setter', '下一隊是港灣颶風。隊上十個人，每個人打法都不一樣。', 'ask', 'think', 'think'], ['me', '那要看誰？', 'short', 'focus', 'calm'], ['setter', '看陳颯。她要扣的時候，整個球館都會聽到。', 'line', 'smirk', 'oh']],
  foe1: [['ace', '喲，妳就是那個新人？', 'grin', 'smirk', 'focus'], ['me', '妳就是那個很大聲的？', 'ask', 'smirk', 'oh'], ['quick', '哈哈哈，隊長，她說妳很大聲！', 'high', 'laugh', 'grin'], ['ace', '……第一球給我。我讓她聽清楚一點。', 'promise', 'bold', 'bold']],
  foe2: [['ace', '不錯嘛，接得住。', 'nod', 'grin', 'grin'], ['ace', '球館見。那裡回音更大。', 'call', 'smirk', 'bold']], foe3: [['ace', '聽清楚了嗎？', 'grin', 'laugh', 'bitter'], ['me', '聽到了。下次換我大聲。', 'own', 'bold', 'oh']],
  win: [['ace', '輸得好痛快！手給我，擊掌！', 'offer', 'laugh', 'laugh'], ['me', '好痛！妳手勁也太大了吧！', 'high', 'laugh', 'haha']], lose: [['setter', '她們五個人都能打，看到最後才知道是誰。', 'two', 'bitter', 'worry'], ['me', '那就等到最後再動。', 'close', 'focus', 'warm']], q: '會會港灣颶風' };
export const GALE_INFO = [['貼在牆上的合照', '港灣颶風十個人，每個人比的手勢都不一樣。背面寫著：「第一球給陳颯。」'], ['便當店的收據', '「葉知夏：左手餐具一份。」她從右邊打過來的球會拐彎。'], ['掉在路上的筆記', '林曜晴的筆記：「一傳到位，就自己點過去。」她托球之前，先看她的眼睛。']];
