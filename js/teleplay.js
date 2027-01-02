// The decision is always cut on a live shot. Only the IDs needed for this
// broadcast are saved, so an old match still has its original cast later.
import {weeks} from './miniseries.js';
import {TRYOUT,REPLIES,STAR_LINES} from './sidelines.js';
import {PLAYERS,TEAMS} from './config.js';
import {tasks,teamFor} from './people.js';
import {routes,chapterNames,rootCast,challenger,current,lead,ending} from './road.js';

const grounds=['hall','park','river','roof','hill','beach','plaza'];
const tag=(ch,n)=>'第 '+(ch+1)+' 章　・　第 '+(n+1)+' 話';
const directions=['reverse','pair','face','look','quiet','listen','promise'];
const cinema=[
  ['face','reverse','listen','promise'],['pair','look','turn','face'],
  ['quiet','grin','think','reverse'],['turn','face','reverse','pair'],
  ['look','quiet','face','promise'],['think','listen','reverse','grin']
];
function readOption(raw,value){
  const [key,...words]=raw.split(' '),task=key.slice(1),role=+key[0];
  return {value,label:words.join(' '),hint:routes[role]+'　·　'+tasks[task][0],task,role};
}
export function issue(ch,n){
  const w=weeks[ch]?.[n];
  if(!w)return;
  const [title,person,item,a,b,c,left,right,y,z,hook]=w;
  return {title,person,item,a,b,c,options:[readOption(left,0),readOption(right,1)],reply:[y,z],hook};
}
export function broadcast(S,part,extra={}){
  const p=current(S),n=p?.episodes.length||0,A=rootCast(S);
  const episode=issue(A.ch,n);
  const k=part==='trial'||part==='seat'?challenger():part==='curtain'?A.rival:
    ({m:A.mate,p:A.partner,r:A.rival})[episode?.person]||A.mate;
  const d=p?.days[n],pick=p?.choices[n]?.index;
  return {kind:'episode',part,ch:A.ch,n,guest:k,pick,won:d?.won,met:d?.met,
    prev:p?.days[n-1]?.won,branch:lead(S),...extra};
}
function build(o,title,crest,court,guest=o.guest){
  const {part,ch,n,pick,won,guest:star}=o;
  const code=['ep',part,ch,n,pick,won==null?'':+won,star,o.end].join('/');
  const f={title,crest,court,teams:['gale',teamFor(guest)],keys:['me',guest],shots:[],code,source:{...o}};
  const shot=(shot,who,line='',info)=>f.shots.push({shot,who,line,...info});
  return [f,shot];
}
const afterWin=[
  '哨聲都停了，我還在等下一顆球。',
  '最後那顆有人叫我的名字。我聽到才敢往前。',
  '贏了耶。怎麼蹲下去以後，腿就站不起來了？',
  '什麼聲音？……喔，我自己的心跳。',
  '可以把計分板多留一下嗎？我想記住它。',
  '讓我先喘一下。等著喔，下一球還是我的。',
  '剛才那個落點，以前我連想都不敢想。',
  '看台上有人跟著我一起跳。妳看到了嗎？'
];
const afterLoss=[
  REPLIES[3],'我知道該往哪裡。腳已經蹬了，就是慢了一點。',
  '我可以輸。可是我不想每次都跟自己說差一點。',
  '分數已經翻回零了。為什麼我還走不開？',
  '剛才要是再多跨一步……我討厭「要是」。',
  '我真的跑不動了。可我還不想聽那聲哨。',
  '妳先去排隊握手。讓我把眼睛擦乾。',
  '今天最討厭的四個字，就是「已經很好」。'
];
export function storyScene(o){
  const {part,ch,n=0,pick=0,guest,won}=o;
  if(!PLAYERS[guest]||guest==='me')return;
  const court=grounds[ch],star=STAR_LINES[guest];
  if(part==='trial'){
    const [f,s]=build(o,'球袋放哪邊？','隊內選拔　・　三對三','plaza');
    s('object',-1,'',{item:'slippers'});s('turn',1,TRYOUT[0]);
    s('dash',0);s('receive',1);s('between',-1);
    s('hurt',0,REPLIES[1]);
    s('quiet',1,'我站在這個位置五年了。剛才妳一衝，我竟然先讓開。');
    s('face',1,TRYOUT[1]);s('reverse',0,REPLIES[2]);
    s('pair',1,'輸的人負責背球袋。兩袋。');s('laugh',0,'那妳等一下教我怎麼綁。');
    s('hit',0);s('wall',1);s('face',1,TRYOUT[2]);
    return f;
  }
  if(part==='seat'){
    const [f,s]=build(o,won?'另一個背帶':'兩袋就兩袋','選拔之後　・　'+o.score.join(' – '),'plaza');
    s(won?'win':'breath',0,won?'我真的搶到這個位置了。':REPLIES[3]);
    s(won?'hurt':'turn',1,won?'我知道要替妳高興。能讓我晚一點嗎？':'綁錯邊了。右邊的扣環讓給我。');
    s('pair',0,won?'妳不用替我高興。下次，記得再來搶。':'都說好了，輸的要背兩袋。');
    s('object',-1,'',{item:'rope'});
    s('reverse',1,won?'一人一條背帶。肩膀借我，剛剛那球我還不想原諒妳。':'我說輸的背。又沒說贏的不能幫忙。');
    s('promise',1,TRYOUT[3]);
    return f;
  }
  if(part==='spot'){
    const [f,s]=build(o,'三分之後','替補席　・　準備上場','hall');
    s('still',0,'球衣是乾的。手心怎麼全是水？');
    s('quiet',1,'站起來，走到底線。從那裡看一次攔網。');
    s('dash',0);s('reverse',0,'球要是往我這裡飛呢？');
    s('face',1,'妳以為叫妳熱身，是要妳上來遞毛巾嗎？');return f;
  }
  if(['pick','answer','result','payoff'].includes(part)){
    const w=issue(ch,n);if(!w)return;
    const opt=w.options[pick],action=tasks[opt.task][2];
    const name=tag(ch,n),where=w.person==='r'?court:grounds[(ch*2+n)%7];
    const [f,s]=build(o,w.title,name,where);
    const [a,b,c,d]=cinema[(n+ch*2)%cinema.length];
    if(part==='pick'){
      const stinger=n===4?0:n===8?1:n===13?2:n===17?3:-1;
      if(stinger>=0&&star&&w.person==='r')s(stinger===2?'hit':'face',1,star[stinger]);
      if(n%5===3)s('dash',1);else if(n%5===2)s('between',-1);
      if(n%3!==1)s('object',-1,'',{item:w.item});
      s(a,1,w.a);s(b,0,w.b);
      if(n%3===1)s('object',-1,'',{item:w.item});
      s(c,1,w.c);
      s(d,0,'',{time:1.35,options:w.options});
    }
    if(part==='answer'){
      s(a,0,opt.label);
      s(action,0);
      s(c,1,w.reply[pick]);
      if(n%4===1)s('dash',0);
    }
    if(part==='result'){
      const i=(ch*3+n+pick)%8;
      s(o.met?action:won?'dash':'between',o.met||won?0:-1);
      s(won?'breath':'hurt',0,(won?afterWin:afterLoss)[i]);
      if(o.met&&!won)s('quiet',1,'剛才約好的，妳做到了。那一球別丟。');
      if(!o.met&&won)s('reverse',1,'贏球的事等一下慶祝。欠的那一招，妳記得吧？');
      s(won?'grin':'turn',1,'',{time:1.24});
    }
    if(part==='payoff'){
      s('object',-1,'',{item:w.item,end:true});
      if(n===19)s('dash',0);
      s(directions[(ch*3+n)%directions.length],1,w.hook);
      s(n===19?'face':n%3===0?'turn':'listen',0,'',{time:1.34});
    }
    return f;
  }
  return special(o,build);
}

const leadLines=[
  '我就是想站在最前面。叫整座看台都記住我的名字。',
  '我想回去找那些輸了球，就再也沒出現的人。',
  '我想聽到有人叫我。也想讓她知道，我一定會回答。'
];
const paths=[
  ['名字寫在第一行','妳要的球迷現在排到街口了。第一個要簽給誰？','給坐在替補席的那個我。記得把第二行空著。','下一季，換她上來搶了。'],
  ['末班車的終點','洗衣店打烊了，妳還帶球網來幹嘛？','後院夠大。以前跟我一起輸的那幾個，都在裡面等。','原來最難贏的，是回到這一站。'],
  ['一個都沒少','第一名的獎金，妳全花在晚餐？','八張桌子剛好。每一隊都要坐下來講一次，壓線那球到底算誰的。','喂，這一桌，明天還比嗎？'],
  ['請點名我','冠軍戰每個人都在喊妳的名字。現在連國家隊也在喊。','開門啊。邀請函我讀到背下來了。','場地有點擠。跟妳搶一個位置的，有六個人。'],
  ['第九張桌子','我借到一座廢棄的舊廠房。妳找得到六個想重來的人嗎？','妳往外看。她們用粉筆把整條街都畫成球場了。','今天新隊報到。規定我知道。從最後一名開始！']
];
export const endingNames=paths.map(q=>q[0]);
export function finishFilm(S){
  return broadcast(S,'ending',{guest:S.road.senior||rootCast(S).mate,end:ending(S),ch:6});
}
function special(o,build){
  const {part,ch,guest}=o;
  const [f,s]=build(o,chapterNames[ch],'第 '+(ch+1)+' 章',grounds[ch]);
  if(part==='decision'){
    f.crest='最後一個問題';f.title='冠軍以後';
    s('object',-1,'',{item:'key'});s('still',1,'如果我們真的贏了，明天早上妳想去哪？');
    s('face',0,'',{options:['去挑戰更高的舞台','回到當初離開的地方','去找一路遇過的人'].map((label,value)=>({label,value,hint:routes[value]}))});
    return f;
  }
  if(part==='ending'){
    const [title,open,answer,echo]=paths[o.end];
    f.crest='終章　・　'+routes[o.branch];f.title=title;
    s('dash',0);s('hit',0);s('receive',1);s('between',-1);
    s('quiet',0,leadLines[o.branch]);s('reverse',1,open);
    s('laugh',0,answer);s('promise',1,TRYOUT[3]);
    s('object',-1,'',{item:['form','key','rice','tickets','chalk'][o.end],end:true});
    s('face',0,echo);s('dash',0);return f;
  }
  return serial(o,f,s);
}

// One unresolved shot carries into the next broadcast. The last entry
// pays off the opening sound cut and leaves the next generation a place.
const arcs=[
  ['board','妳好。球袋是新的，裡面有一封退件。','這裡不收新人？','不收第八名以外的新人。今天起，七隊都在我們前面。',
   '我撿到第二段。球落地以前，有人在叫妳的名字。','等一下，這是球館的廣播？','送貨的說，明早六點把原帶交給我們。她已經在樓下等了。',
   '一場球，對手比哨聲早到。','倒帶。她第一步到底什麼時候踏出去的？','我把球送出去的時候，妳最好已經在空中了。'],
  ['parcel','有人拿整晚的加班費，換我們陪她打一場。','送貨的那位？','她說跑得最快的那一年，自己把最重要的人丟下了。',
   '快攻那個人，我們追上了。可是錄音還少一個聲道。','為什麼另一條線全是風？','錄音機是從河裡撈上來的。撈它的人說，裡面還有一顆球。',
   '我跟在所有人後面。掉下來的東西我都撿。','包括一年前沒接到的球嗎？','妳敢沿著河堤一直跑，跑到沒有路嗎？'],
  ['boat','球館要拆那天，妳把自己的護膝留給了誰？','一個跟我搶後排的人。後來她一次都沒回來。','她回來了。每天清晨，從這座橋跑到下一座。',
   '那台錄音機終於能播了。妳聽，這裡有四下鞋底。','還有一下。輕得像有人在敲桌子。','我把聲音傳給音響行。接電話的人說，那一下是她敲的。',
   '全場同時拍手，會漏掉誰的腳步？','一、二……她怎麼停了？','妳敢不敢在自己的應援聲裡，承認妳害怕？'],
  ['drum','那天她在場邊打拍子。有人纏著繃帶，還想回去。','拿一個拍子換她坐下，夠嗎？','她不認輸。最後整面看台都跟著她拍反了。',
   '五下。那個人一直敲到天亮。','敲的是什麼？','球館維修單。那年最後一個留下來修地板的人，剛好是下一個對手。',
   '山路上的跑步聲，十二個人只剩十一個。','誰把自己的鞋留在半山腰？','妳再跟我說一句沒關係，我就真的跟妳翻臉。'],
  ['glove','她把整片壞掉的地板拆下來，扛回山上。','丟分的地方也搬得動？','搬得動。可是她站上去，就再也不敢起跳。',
   '她留了一小塊木板給我們。背面刻了一行字。','這是我以前練球的地方。怎麼會……','當年那間球館拆下來的燈，今天在海邊全亮了。',
   '這條路的燈只能留一晚。','幾點熄？','等最後一個捨不得回家的人，終於肯走。'],
  ['lamp','我以為看見燈亮，就算回家了。','妳的球館還剩什麼？','四盞燈。一整箱退件。還有一個從去年就在等我的對手。',
   '去年那場球的影像，播到最後兩秒，竟然還有一個人。','她穿著冠軍隊的外套，在替誰加油？','把音量開大一點。她剛剛叫的是不是妳的名字？',
   '在第一名待了三年，妳想不想跟我換一次位置？','妳為什麼要讓？','我從來沒說要讓。站到我這裡，妳就聽得到了。'],
  ['recorder','那年的送別賽，我聽見有人在最後一排喊。','那個人後來下場了，跟我隔著一張網。','那妳就上去，把當時沒說完的話喊給她聽。',
   '那一聲回答，整座球館都聽到了。','先別關機。當初拿錄音機的人呢？','背著兩個球袋，蹲在場邊。她哭了。',
   '明天早上六點，球館又有新人報到。','這次該換誰去開門？','鞋帶綁好。我要跟妳搶同一個位置。']
];
function serial(o,f,s){
  const {part,ch,branch,guest}=o,book=arcs[ch];
  const [item,first,ask,last,end,query,cut,pv1,pv2,pv3]=book;
  const star=STAR_LINES[guest];
  if(part==='op'){
    f.crest='片頭　／　零秒扣殺';f.title='聽見我，就往前';
    f.score='rally';f.court=grounds[(ch+1)%7];
    const opening=[['dash',0],['hit',1],['save',0],['between',-1],['listen',1],['set',1],['hit',0],['wall',1]];
    const middle=[['dash',1],['receive',1],['set',0],['wall',0],['save',1],['dash',0],['hit',1],['grin',0]];
    const final=[['between',-1],['face',0],['turn',1],['dash',0],['save',1],['set',0],['wall',1],['hit',0]];
    const sequence=ch<2?opening:ch<5?middle:final;
    for(const [clip,actor] of sequence)s(clip,actor,'',{time:clip==='between'?1.75:1.22});
    s('promise',0,REPLIES[0]);s('win',1,'',{time:2});
  }else if(part==='recap'){
    f.crest=ch?'上回提要':'序幕　／　一年前';f.title=ch?chapterNames[ch-1]:'那聲哨響';
    if(ch){
      const q=arcs[ch-1];
      s('wall',1);s('save',0);s('hit',0);
      s('win',1,'',{time:1.65});s('object',-1,'',{item:q[0]});
      s('quiet',1,q[4]);s('look',0,q[5]);s('face',1,q[6]);
    }else{
      s('set',1);s('hit',0);s('between',-1);
      s('listen',1,TRYOUT[4]);s('hurt',0,REPLIES[1]);
      s('object',-1,'',{item:'recorder'});s('quiet',0,'停。那兩秒先別剪掉。');
    }
  }else if(part==='cold'){
    f.crest='第 '+(ch+1)+' 章　／　開場';s('object',-1,'',{item});
    s('look',1,first);s('reverse',0,ask);s('face',1,last);
    s('turn',0);s('dash',0);
  }else if(part==='curtain'){
    f.crest='名次賽　・　賽點';f.court='hall';
    const title=TEAMS[teamFor(guest)]?.name||'';
    f.title='對決　'+title;
    s('turn',1,star?.[0]||TRYOUT[2]);
    s('quiet',0,leadLines[branch]);s('dash',1);
    s('hit',1,star?.[2]||'來吧！');s('save',0,REPLIES[0]);
    s('face',0,'',{time:1});
  }else if(part==='cliff'){
    f.crest='第 '+(ch+1)+' 章　・　終場之後';
    s('object',-1,'',{item,end:true});s('turn',1,end);
    s('reverse',0,query);s('face',1,cut);s('listen',0,'',{time:1.55});
  }else if(part==='ed'){
    f.crest='片尾　／　零秒扣殺';f.title='一起回去吧';f.score='over';
    s('breath',0);s('object',-1,'',{item,end:true});
    s('still',-1);s('turn',1);s('pair',1);s('laugh',0);
    s('dash',0);s('promise',1,TRYOUT[3]);
  }else if(part==='next'){
    f.crest=ch<6?'下集預告':'特別篇預告';
    f.title=chapterNames[ch+1]||'從第一名開始';f.score='rally';
    f.court=grounds[(ch+1)%7];
    s('dash',1);s('face',1,pv1);s(['wall','save','receive','set','hit','wall','hit'][ch],1);
    s('reverse',0,pv2);s('hit',0);s('face',1,pv3);
  }else return;
  return f;
}
