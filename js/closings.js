// The ball between two players. A shot is [action, speaker, line].
// A negative speaker marks a caption or just a beat of silence.
// Keep this script independent of the renderer so the diary can replay
// a decision without re-entering the quest or its reward code.
import {storyScene} from './teleplay.js';
import {CHAPTERS} from './saga.js';
import {STORIES,EVENTS} from './stories.js';
import {PLAYERS,TEAMS} from './config.js';
import {PARTNER} from './growth.js';
const C=CHAPTERS;
const first=[
  [['between',-1,'第一天合練，最後一球。'],['quiet',1,'……沒關係。'],['hurt',0,'她是不是想說，以後這顆別碰？']],
  [['dash',0,'我把鬧鐘撥快了十分鐘。'],['breath',1,'妳來晚了。'],['look',0,'……妳到底幾點起床的？']],
  [['between',-1,'河堤　清晨五點四十'],['still',0,'背後有人跑過來，我就會讓。'],['promise',1,'那我喊名字。妳聽見了再讓。']],
  [['dash',-1,'樓頂的喇叭壞了一邊。'],['breath',1,'先別開音樂。妳聽。'],['look',0,'我起跳前，妳的鞋會響兩下。']],
  [['dash',0,'到山頂那棵樹就好……'],['breath',1,'妳指的是哪一棵？'],['laugh',0,'妳別逗我，會岔氣啦！']],
  [['still',-1,'天黑前，海風把腳印都吹平了。'],['quiet',0,'第一天那顆球，妳還記得嗎？'],['hurt',1,'我連它彈了幾下都記得。']],
  [['between',-1,'球館開門前，沒有觀眾。'],['promise',1,'還有一顆，一直沒收進球車。'],['look',0,'今天換我喊。妳跟上喔。']]
];
const gates=[
  [['breath',0,'我以為練完就能回家了。'],['dash',1,'妳忘了？輸的人得把球車推回去。']],
  [['receive',0,'那麼快，怎麼搶得到？'],['look',1,'球還沒離手，她的腳先動了。']],
  [['set',1,'聽見妳在後面喊了。'],['grin',0,'還以為全被風帶走了。']],
  [['dash',1,'一、二、三……停！'],['laugh',0,'這次連妳也踩錯拍了吧。']],
  [['wall',0,'走到這裡，腿都軟了。'],['promise',1,'靠過來一點。兩個人一起封。']],
  [['breath',1,'沙好燙。'],['quiet',0,'……我還在等妳回答。']]
];
const rivals=[
  [['wall',0,'她的手比球網還寬。'],['look',1,'看她小指外面，還有一條縫。']],
  [['dash',1,'快一點！'],['breath',0,'已經跑到頭了！'],['think',1,'……那我晚一點把球給妳。']],
  [['receive',0,'聽到腳步了。'],['turn',1,'別忘了回頭，還有第三個人。']],
  [['quiet',0,'她在等我們先跳。'],['wall',1,'下次等她先轉肩。']],
  [['breath',0,'我都扣麻了。她們不痛嗎？'],['still',1,'她也在揉手。別先移開眼睛。']],
  [['between',-1,'潮水退了，又剩下中間那一道縫。'],['hurt',0,'妳說沒關係，我以為妳不想再讓我接。'],['quiet',1,'我在氣自己。明明我看到了，卻沒喊。'],['promise',0,'下次，一個接，一個跟。']],
  [['wall',1,'這就是三連霸的牆。'],['turn',0,'妳看，球落下來的時候……'],['dash',1,'她們也在拼命往前跑。']]
];
const endings=[
  [['still',-1,'贏球那晚，球館最後一盞燈。'],['quiet',1,'都贏了，還不回家？'],['breath',0,'有一球沒接到。'],['promise',1,'那我發。']],
  [['dash',-1,'隔天，兩人的鬧鐘都沒響。'],['look',0,'原來妳也睡過頭了。'],['laugh',1,'噓。教練以為我們約好一起到。']],
  [['receive',1,'我來！'],['set',0,'後面還有我！'],['grin',1,'這次妳沒回頭，就知道我在。']],
  [['still',-1,'賽後，場館裡只剩鞋底的聲音。'],['dash',1,'一、二。'],['hit',0,'現在！'],['laugh',1,'這一拍，終於是我們的了。']],
  [['breath',0,'最後那一下，我連手都抬不起來。'],['quiet',1,'我看到了。所以我往妳那邊挪了一步。'],['promise',0,'這一步我記得。']],
  [['between',-1,'海邊的路燈亮了。'],['hurt',1,'那天我跑去撿球，躲著妳哭。'],['quiet',0,'我在球車另一邊。'],['laugh',1,'難怪球車一直在抖。'],['promise',0,'明天別說沒關係。喊我的名字。']],
  [['between',-1,'決賽的喧聲遠了。她們又站回第一天的位置。'],['save',0,'我來！'],['set',1,'接著！'],['hit',0,'再一球！'],['win',-1,'這次，球沒落在兩人中間。'],['promise',1,'明早五點四十。球館見。']]
];
const defeats=[
  ['我喊了，可是聲音小得只有自己聽得見。','我剛才聽見了。再喊一次，對著我。'],
  ['追了整場，連她的影子都慢半步。','明早練第一步。發球機我借到了。'],
  ['我看到前排就鬆手了。那球是我的。','把錄影倒回去。妳看，我也站錯了。'],
  ['我一直在數拍子。連自己起跳都忘了。','我陪妳重看。這次把聲音關掉。'],
  ['那道牆，我今天真的打不穿。','明天我站對面。妳試著打我的指尖。'],
  ['明明講好了。我一著急，還是沒出聲。','我也怕。先從叫我的名字開始。'],
  ['別叫我抬頭。我還不想看她們舉杯。','好。我坐這裡。等妳想練球了叫我。']
];
const rematch=[
  '那天說要妳再發一球。後來我們發了八十七球。','妳陪我練的第一步，剛才追上了。','錄影裡站錯的那兩個人，今天都補到了。',
  '這回沒數拍子。我聽見了。','昨天那顆打在妳小指上，今天派上用場啦。','這一次，風再大我也聽得見。','上次坐在地上，妳真的陪我坐到關燈。'
];
const pairEnd=[
  ['晚了一步也沒關係。妳看，後面有人。','多出來的第一百零一球，送妳。','下次帶兩瓶。妳每次都說妳不渴。'],
  ['眼睛也要休息。','妳猜錯了。她只是回頭等朋友。','茶涼了。妳還在看人家的腳。'],
  ['人高有人的煩惱。','原地再來。這次我數妳的滯空。','一層樓二十階。今天走了八層。'],
  ['廣場的裁判有兩隻翅膀。','飛走了。好，這分算牠的。','明天牠認得我們嗎？'],
  ['浪聲停了一拍。','再晚一點點，這顆就擦線了。','平常不說話的人，原來很會陪人。'],
  ['風從河面吹過來。','好窄的縫。這下連風都過不去。','以後我也會站在妳旁邊。'],
  ['午休剩五分鐘。','最後那顆，直線比昨天更準。','飯盒底下還有一張手寫的加油。'],
  ['天台的水塔，把影子拉得很長。','下次先墊毛巾！真的！','哪一間都好，妳帶路。'],
  ['山路盡頭，風先到了。','明天乾脆帶球鞋來上班吧。','下坡慢一點。我想多看一下海。'],
  ['一顆球從樹梢落下來。','那個高度，第一次有人碰到。','小朋友說，長大想跟妳一樣高。'],
  ['海風吹起冰店的簾子。','剛才妳的眼神，偷看了一下冰櫃。','芒果的給妳。我吃另一支。'],
  ['潮水來了，她還站在原地。','我不服，再比一次！','明天我帶兩條乾的。'],
  ['決賽前的最後一次合練。','一百零一。這球換我托給妳。','兩個人緊張，就各分一半吧。'],
  ['更衣室的門縫透出一點光。','先從第一顆發球開始。','我的那朵，我想夾進出賽證裡。']
];
const shiftEnd=[
  ['那張申請單貼在球車上。','看台第一個到的人，手裡還拿著印章。'],
  ['搬完最後一箱，她們已經不想坐電梯了。','有二十箱東西，還好有十雙手。'],
  ['印表機終於吐出一張歪掉的賽程表。','修理師傅走時，順手拿了一張賽程表。'],
  ['大廳裡，球永遠停在最高的地方。','閉著眼睛的那兩個，偏偏笑得最開心。'],
  ['那盞燈底下多了一張禁止扣球的紙條。','比賽散場了，嗓子還是啞的。'],
  ['第二天，每層樓的電梯口都有那四個字。','最先道謝的人，反而收到了最多加油。'],
  ['老遠就聽見她在敲加油棒。','第一排，連一個空位也沒有。']
];
const leagueScenes={
  open:[['set',1,'第一球。'],['hit',0,'說好了，這一整季都算數！']],
  d1:[['save',1,'背後有我！'],['turn',0,'剛才，真的一次也沒回頭。']],
  d2:[['wall',0,'等……'],['wall',1,'就是這裡！'],['laugh',0,'她們的快攻，比我們先落地了。']],
  d3:[['set',1,'再靠左一點。'],['hit',0,'原來這邊也有路。']],
  d4:[['think',0,'坐得遠，才看得見她們往哪邊挪。'],['promise',1,'下場換我替妳看。']],
  d5:[['dash',0,'再輕一點。'],['look',1,'糟了，這一次我真的沒聽見。']],
  eve:[['between',-1,'熄燈前，兩個人還沒走。'],['quiet',1,'我也會怕。'],['promise',0,'那明天，妳就聽我喊。']],
  cup:[['save',0,'還沒落地！'],['set',0,'上去！'],['hit',1,'收到！'],['win',-1,'最後一球之後，沒有人先鬆手。']],
  next:[['set',1,'今年的第一球。'],['grin',0,'等這球，等了一整個休賽季。']]
};
const interludes={
  as1:['hit','第二十球落地，球館準時熄燈。','quiet','早班車還沒到，兩個人已在球館門口。'],
  as2:['laugh','兩個便當盒一樣空。','think','便當盒底下墊著手畫的站位圖。'],
  lq1:['save','第十球，她把膝蓋藏好了。','grin','護膝上多了一隻小雞，歪歪的。'],
  lq2:['dash','隔天，兩人都帶了兩杯豆漿。','promise','電梯修好了。樓梯上還有兩個人的聲音。'],
  th1:['wall','她們又試了一次。這回沒碰到門。','laugh','總務第一次收到兩個人聯名的申請。'],
  th2:['wall','手伸得更高了，指尖還沾著網帶的粉。','think','球還在手上，她已經看見了方向。'],
  te1:['laugh','隔天，那顆鈕扣回到球袋上。','dash','糖還沒化完，兩人已經跑到另一頭。'],
  te2:['set','第三次，連自己人都跟著起跳。','hit','球落在邊線內，一隻鞋的寬度。'],
  xl1:['hit','第一顆左手球，飛上了看台。','promise','表格右下角多了一個小小的笑臉。'],
  xl2:['dash','第十球，終於打到標記上。','turn','第二天早上，她先敲了教練的門。']
};
const afterPress={
  fans:['turn','看台的人走了，走廊上還有人等簽名。'],
  trust:['think','教練把板擦遞過來。這一球，換妳畫。'],
  bond:['promise','她把明天早上的鬧鐘，往前調了十分鐘。']
};
function season(o){
  const {won,stage,bench,reply}=o;
  const result=stage==='final'?won?
    [['still',-1,'頒獎台搭好了，兩個人卻先跑回場邊。'],['quiet',1,'我第一次上場，妳說要替我留一個位子。'],['win',0,'第一排。妳站中間。']]:
    [['between',-1,'銀牌還沒掛上，對面的彩帶已經落下來。'],['hurt',0,'我想贏到……連恭喜都說不出口。'],['quiet',1,'慢慢來。先陪我把鞋帶解開。']]:
    stage==='watch'?[['still',-1,'決賽當天，沒有她們的名字。'],['hurt',0,'聽見哨聲，我還是想站起來。'],['dash',1,'走吧。隔壁的場我借好了。']]:
    won?[['turn',1,'那張記分紙，妳折了幾次？'],['grin',0,'剛好放得進口袋。明天拿給家裡看。']]:
    [['still',-1,'離開球場時，沒有人按電梯。'],['quiet',0,'想走樓梯。'],['promise',1,'好，走到妳想說話。']];
  if(bench&&stage!=='watch'){
    result.splice(0,result.length,['still',-1,'今天，她的鞋底還很乾淨。'],
      ['quiet',0,won?'她們贏的時候，我喊得最大聲。可我也想站在裡面。':'坐在場邊，連伸手去救都做不到。'],
      ['promise',1,'明天妳來接。我要發最難的那一顆。']);
    if(stage==='final')result.push(won?['win',-1,'金牌也有她的一份。']:['turn',-1,'銀牌貼著胸口，她把下一季的日期寫在手背上。']);
  }
  if(reply&&afterPress[reply]){
    // Quote the actual choice before the scene it prompted.
    const [shot,caption]=afterPress[reply];
    if(o.answer)result.push(['look',0,o.answer]);
    result.push([shot,-1,o.response||caption]);
  }
  return result;
}
const situation={
  gate:'街頭挑戰',foe:'賽前交手',win:'晉級',loss:'惜敗',start:'序曲',
  friend:'球友',work:'下班以後',league:'聯賽',event:'隊友篇',defend:'衛冕戰',
  rest:'池畔休息',buddy:'兩人練習',again:'再會',season:'職業賽季'
};
function select(o){
  const {kind,ch,won,option,id}=o;
  const side=option===1?1:0;
  switch(kind){
    case 'start':return first[ch];
    case 'gate':case 'foe':{
      const list=kind==='foe'?rivals:gates;
      if(won)return list[ch];
      if(kind==='foe'&&ch===5)return [['between',-1,'輸了的兩個人沒走。'],...rivals[5].slice(1)];
      return [['between',-1,'散場了，球還在彈。'],
        ['hurt',0,kind==='foe'?'我不甘心。正式賽，我還要碰到她們。':'就差這一步。我怎麼偏偏在這裡停住？'],
        ['promise',1,kind==='foe'?'剛才我在後排，看見空位了。回去畫給妳。':'別走。趁腳還記得，陪我再跑一次。']];
    }
    case 'win':{
      const shots=[...endings[ch]];
      if(o.retried)shots.splice(ch===6?1:0,0,['look',0,rematch[ch]]);
      return shots;
    }
    case 'loss':{
      const [a,b]=defeats[ch];
      return [['between',-1,''],['hurt',0,a],['quiet',1,b],
        ...(o.retried?[['dash',-1,'第二天，她比約好的時間早到了半小時。']]:[])];
    }
    case 'friend':{
      const i=o.slot+2*ch,lines=pairEnd[i];
      return [['still',-1,lines[0]],[[['receive','look','wall','laugh','hit','wall','dash','save','dash','wall','look','breath','set','hit'],
        ['breath','quiet','dash','grin','quiet','promise','laugh','look','still','grin','laugh','quiet','promise','grin']][side][i],-1,lines[1+side]]];
    }
    case 'work':return [[side?'look':'breath',-1,'下班以後，還有人為這支球隊忙著。'],
      [[['grin','dash','look','hit','laugh','promise','win'],['turn','win','grin','laugh','win','turn','win']][side][ch],-1,shiftEnd[ch][side]]];
    case 'event':{
      const t=interludes[id];
      return [['look',-1,EVENTS[id].ask.a[side].t],[t[2*side],-1,t[2*side+1]]];
    }
    case 'league':return leagueScenes[id];
    case 'rest':return [['breath',-1,'風從水面吹過來。'],['quiet',1,'妳可以把肩膀借我靠一下嗎？']];
    case 'defend':return won?[['hit',-1,'記分板翻回零比零。'],['laugh',1,'真奇怪，衛冕一次，追我們的人就多一個。']]:
      [['between',-1,''],['quiet',0,'好久沒有站在這邊，看她們慶祝了。'],['turn',1,'我們知道怎麼從這裡走回去。']];
    case 'buddy':return [['receive',0,'妳喊的時候，我有聽見。'],['set',1,'再傳一球！'],['promise',-1,'約好的練習，兩個人都沒遲到。']];
    case 'again':return won?[['breath',1,'下回可不會再讓妳們得手。'],['grin',0,'那就下回見。']]:
      [['still',1,'還打嗎？'],['turn',0,'我把鞋帶綁緊一點就來。']];
    case 'season':return season(o);
  }
}
const numerals='一二三四五六七';
import {personalScene} from './people.js';
export function closing(o){
  if(o?.kind==='episode')return storyScene(o);
  if(o?.kind==='people')return personalScene(o);
  const shots=select(o);
  if(!shots?.length)return;
  const {kind,ch=0,id,option,mate,team,slot,stage}=o;
  const script=kind==='league'?STORIES[id]:kind==='event'?EVENTS[id]:null;
  const fallback=PARTNER.me||TEAMS.gale.six.find(k=>k!=='me');
  const keys=script?.pair||['me',mate&&mate!=='me'&&Object.hasOwn(PLAYERS,mate)?mate:fallback];
  const court=o.court||(['start','gate','foe','friend'].includes(kind)?C[ch].court:kind==='rest'?'park':'hall');
  const crest=situation[kind];
  const title=script?.t||(
    kind==='season'?'第 '+o.year+' 季　'+(stage==='watch'?'看台上':stage==='final'?'冠軍賽':'第 '+o.day+' 場'):
    kind==='friend'?'和'+PLAYERS[keys[1]].name+'的約定':
    kind==='work'?['印章','二十箱','維修單','那張合照','天花板','手寫的紙條','第一排'][ch]:
    ['start','gate','foe','win','loss'].includes(kind)?'第'+numerals[ch]+'章　'+C[ch].t:
    kind==='again'?TEAMS[team]?.name:kind==='buddy'?PLAYERS[keys[1]].name+'的邀請':kind==='defend'?(o.won?'守住了':'再爬一次'):'五分鐘就好');
  const second=kind==='work'?'st_work':team||'gale';
  const printed=[kind,id,ch,slot,option,o.won==null?'':+o.won,o.retried?1:0,mate,team,
    kind==='season'?o.year+'-'+o.day:''].join('/');
  return {title,crest,shots:shots.map(([shot,who,line])=>({shot,who,line})),
    court,keys,teams:['gale',second],code:printed,source:{...o}};
}
export function filmId(S){
  for(const [key,v] of Object.entries(STORIES))if(v===S)return {kind:'league',id:key};
  for(const [key,v] of Object.entries(EVENTS))if(v===S)return {kind:'event',id:key};
}
export function epilogueSeason(s,choice){
  const d=s.d, r=d.last, watched=s.finished&&!([d.cup.a,d.cup.b].includes(s.team));
  return {kind:'season',year:d.year,day:r?.day||s.day,stage:watched?'watch':s.finished?'final':'round',
    won:s.finished?d.cup.winner===s.team:r?.won,bench:!r?.played,
    reply:choice?(choice.bond?'bond':choice.fans?'fans':'trust'):null,answer:choice?.text,response:choice?.line,mate:choice?.partner||PARTNER.me};
}
