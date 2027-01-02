// In-town career screens. The portrait is the live skinned figure in World.lens.
import {elapsed,displayHours,storyLabel} from './road.js';
import {people,sideData,teamFor,invite,claim,activeSide,routeCount,tasks} from './people.js';
import {STORIES_BY_PLAYER} from './sidelines.js';
import {FRIENDS,WORK} from './saga.js';
import {measure,jumpGain} from './reach.js';
import {describe} from './trial.js';
import {compare} from './trialview.js';
import {showTryout} from './tryoutview.js';
import {GEAR,SLOTS,equip} from './equipment.js';
import {changeFit,matchGear,stylePlayer} from './accessories.js';
import {wardrobe} from './wardrobe.js';
import { TEAMS, PLAYERS, HEARTS } from './config.js';
import { HOME, PARTNER, ROUTES, route, savingAt, TREE_CAP } from './growth.js';
import { face } from './faces.js';
import { STOPS, CIRCUIT, JOB, DEALS, LEVELS, TASKS, ATTRS, SCOREKEYS } from './pro.js';
import { GOALS } from './street.js';
import { AREAS } from './town.js';
import { OFFICE, LIFT } from './saga.js';
import {routeTo,reachOf,distanceLeft} from './itinerary.js';

function el(tag,c,...items){
  const node=document.createElement(tag);
  if(c)node.className=c;
  node.append(...items.filter(i=>i!=null));return node;
}
const div=(c,...items)=>el('div',c,...items), sm=x=>el('small','',x), b=x=>el('b','',x);
const button=(c,f,...items)=>{const a=el('button',c,...items);a.type='button';a.onclick=f;return a;};
const num=x=>el('strong','',x);
const pill=(x,c='')=>el('span','cpBadge '+c,x);
const starText=n=>'★'.repeat(n)+'☆'.repeat(3-n);
function meter(p){
  const i=el('i');i.style.width=Math.max(0,Math.min(100,p*100))+'%';
  return div('cpMeter',i);
}
const nfmt=x=>Number(x||0).toLocaleString('en-US');
const wide=(name,val)=>div('cpWide',b(name),el('span','',val));
const row=(name,...cols)=>div('cpHead',b(name),...cols);
const trial=key=>STOPS[key]?.n||'市民球館';
const taskName=t=>t.label+' × '+t.goal;
function statLine(stats,keys=['points','assist','pass','block']){
  return div('cpLine',...keys.map(k=>div('',num(stats[k]||0),sm(SCOREKEYS[k]))));
}
function bestShots(r){
  const titles={attack:'進攻',serve:'發球',rebound:'觸地後反彈'};
  return Object.entries(titles).filter(([k])=>r.peak?.[k]>0).map(([k,n])=>n+' '+r.peak[k]).join('　');
}
function changeFocus(t,k){t.pro.pick(k);t.io.snd.tap();}

export function reportCard(R,r){
  if(!r)return;
  const task=TASKS[r.job],extra=[];
  if(r.week)extra.push('章節訓練 +'+elapsed(r.week.value)+'　累計 '+displayHours(r.week.total));
  if(r.challenge){
    const {met,task,count}=r.challenge;
    extra.push((met?'✓ ':'')+tasks[task][0]+'　'+count+' / '+tasks[task][1]);
  }
  if(r.round)extra.push('第 '+r.round+' 場'+(r.starter?'先發':r.grade==='候補'?'候補':'替補上場')+
    (r.salary?'　含合約收入 '+r.salary+' 萬':''));
  if(r.role)extra.push('升為'+LEVELS[r.role][1]);
  if(r.skill)extra.push(task.n+'提升');
  if(r.deal)extra.push(DEALS[r.deal].n+'履約');
  if(r.link)extra.push(PLAYERS[r.buddy].name+' 配合 '+r.link+' 次　默契 +6');
  if(r.buddy&&!r.link)extra.push('未與'+PLAYERS[r.buddy].name+'連續觸球');
  if(r.invitation){
    const v=r.invitation;
    extra.push(PLAYERS[v.k].name+'　'+(v.ready?'約定達成，回生涯找她':tasks[v.task][0]+' '+v.tally+'/'+v.needed));
  }
  if(r.partner)extra.push(PLAYERS[r.partner].name+' 默契 +'+r.bond);
  if(bestShots(r))extra.push('最快球速　'+bestShots(r)+' km/h');
  if(r.trophy)extra.push('衛冕一輪　獎金 170 萬');
  const doc=div('cpReport',div('cpPerformance',div('cpGrade',sm(PLAYERS.me.name),b(r.grade)),statLine(r.stats)),
    div('cpSummary',b((r.met?'✓ ':'')+task.label+' '+r.stats[r.job]+'/'+task.goal),sm('信任 +'+r.trust+'　球迷 +'+r.fans)));
  if(extra.length)doc.append(div('cpHonors',extra.join('　·　')));
  doc.dataset.pass=r.met?'yes':'no';
  R.append(doc);
}

function seasonLevel(p){
  const next=LEVELS[p.role+1],l=LEVELS[p.role],trust=p.d.trust;
  const m=div('cpLevel',wide('教練信任　'+l[1],next?trust+' / '+next[0]:trust+'　最高階'),
     meter(next?(trust-l[0])/(next[0]-l[0]):1));
  if(next)m.append(sm('升為'+next[1]+'後，'+next[2]));
  return m;
}
export function badge(t){
  const {growth,$}=t.io,p=t.pro,lv=growth.at('me'),a=$('tProfile');
  a.replaceChildren(face('me'),div('',b(PLAYERS.me.name),sm('LV. '+lv.lv+'　'+LEVELS[p.role][1]),meter(lv.top?1:lv.xp/lv.need)),
    div('cpOV',sm('總評'),num(p.ratings(growth).overall)));
  a.classList.toggle('trainable',growth.points('me')>0);
  $('tWalk').classList.toggle('hide',!t.io.world.goal);
}
export function present(t,section='player'){
  const {save,growth,snd,world:W,$,bond}=t.io;
  if(W.mode!=='walk'||W.view||!t.S.st)return;
  const p=t.pro,d=p.d,me=PLAYERS.me,team=TEAMS.gale,R=$('pro');
  const categories={player:'球員',skill:'分工',league:'街球',deal:'合約',diary:'紀錄',more:'球隊'};
  let slot='shoe',trialKey,feedback='',group='',inScene=false;
  async function meeting(mate){
    if(inScene||t.io.encore.playing)return;
    inScene=true;
    const S=t.S,a=activeSide(S),p=sideData(S,mate),opt=p.chosen;
    const movie=(step,option,replay=false)=>t.io.encore.play({kind:'people',step,mate,option,done:p.done},replay);
    try{
      if(a?.k===mate&&a.p.ready){
        await movie(2,opt);
        if(claim(t,mate))feedback=PLAYERS[mate].name+'　默契 +15　經驗 +70　經費 +12 萬';
      }else if(p.done===3){
        await movie(2,p.reward??0,true);
      }else if(a?.p.ready){
        feedback='先去見'+PLAYERS[a.k].name+'，完成約定。';group='';
      }else{
        const choice=await movie(0);
        if(choice==null)return;
        if(invite(S,mate,choice)){
          t.keep();await movie(1,choice);
          feedback='已約好　'+tasks[activeSide(S).task][0];
        }
      }
    }finally{
      W.cut=true;inScene=false;
      if(R.isConnected&&R.classList.contains('cp')){group='';draw();}
    }
  }
  const peopleLink=()=>{
    const a=activeSide(t.S);
    const txt=a?PLAYERS[a.k].name+'　'+(a.p.ready?'赴約 ›':a.rule[0]+'　'+(a.p.tally||0)+'/'+a.rule[1]):
      '球館內外的 77 個故事';
    return button('cpSchedule cpPeople',()=>goto('people'),div('',b('球友的約定'),sm(txt)),b(routeCount(t.S)+' / 154　›'));
  };
  const resetFit=()=>{
    if(W.kitFocus){W.kitFocus=null;W.portraitTurn=0;W.cut=true;stylePlayer(W.hero.c,'me',save);}
  };
  const back=()=>{resetFit();R.className='hide';R.replaceChildren();W.mode='walk';W.calm=1.8;W.cut=true;W.ui();t.banner();t.keep();};
  W.stopGuide();W.stick.id=null;W.look.id=null;W.stick.x=W.stick.y=0;W.keys={};W.knob();
  W.mode='career';W.portraitTurn=0;W.cut=true;W.ui();W.rest(W.hero,W.hero.p.yaw);
  const head=div('cpTop',button('cpBack',()=>{snd.tap();back();},'‹　返回'),b('我的生涯'),sm('第 '+(t.S.day||1)+' 天・'+p.daypart));
  const orbit=div('cpOrbit');let drag;
  orbit.onpointerdown=e=>{drag=[e.pointerId,W.io.at(e)[0],W.portraitTurn];orbit.setPointerCapture?.(e.pointerId);};
  orbit.onpointermove=e=>{if(drag?.[0]===e.pointerId)W.portraitTurn=drag[2]-(W.io.at(e)[0]-drag[1])*.012;};
  orbit.onpointercancel=orbit.onpointerup=()=>{drag=null;};
  const bio=div('cpBio'),nav=div('cpTabs'),page=div('cpPage pg'),footer=div('cpDock');
  R.replaceChildren(orbit,head,bio,div('cpSheet',nav,page,footer));
  R.className='cp';R.style.setProperty('--club',team.col.main);
  const launch=(f,k)=>{back();snd.card(.6);f(()=>{t.resume();present(t,section);},k);};
  const target=id=>{back();t.navigate(id);};
  const navLink=(id,name,kind='cpPrimary')=>button(kind,()=>goto(id),name);
  const goto=k=>{snd.tap();section=k;trialKey=undefined;feedback='';draw();};
  function draw(keep=false){
    const scroll=keep?page.scrollTop:0,lv=growth.at('me'),pt=growth.points('me'),{stats,overall}=p.ratings(growth);
    if(section!=='gear')resetFit();
    R.classList.toggle('trialOpen',section==='trial');
    head.querySelector('b').textContent=section==='trial'?'同球比較':'我的生涯';
    const active=section==='people'?'more':section==='films'?'diary':['gear','train','ability','trial'].includes(section)?'player':section;
    nav.replaceChildren(...Object.entries(categories).map(([key,name])=>{
      const a=navLink(key,name,key===active?'on':'');a.dataset.tab=key;a.setAttribute('aria-pressed',key===active);return a;
    }));
    bio.replaceChildren(div('cpID',div('cpIDTop',sm(team.name),sm(me.pos+'　'+Math.round(me.h*100)+' cm')),
      div('cpName',num(me.no),b(me.name))),div('cpRank',sm('總評'),num(overall)),
      div('cpLV',b('LV. '+lv.lv),meter(lv.top?1:lv.xp/lv.need),sm(lv.top?'最高等級':lv.xp+' / '+lv.need+' XP')));
    page.replaceChildren();footer.replaceChildren();page.dataset.screen=section;
    const add=(...nodes)=>page.append(...nodes);
    const foot=(...nodes)=>footer.append(...nodes);
    switch(section){
      case 'player':{
        add(div('cpVitals',...[[d.fans,'球迷'],[d.trust,'教練信任'],[d.wins+' / '+d.games,'勝場 / 場次'],[p.grade,'上場評價']].map(([n,txt])=>div('',num(typeof n==='number'?nfmt(n):n),sm(txt)))));
        add(button('cpSchedule cpSeason',()=>{back();t.seasonHub();},div('',b('職業球季　'+t.season.fixtureName),sm(t.season.subtitle)),b('進入 ›')));
        if(!t.done)add(button('cpSchedule cpRoad',()=>{back();t.routeHub();},div('',b(t.S.road?'我的賽程':'長篇生涯'),sm(t.S.road?storyLabel(t.S):'保留進度，加入長篇賽程')),b('開啟 ›')));
        add(peopleLink());
        add(row('能力值',pill(LEVELS[p.role][1]),sm('可用點數 '+pt)));
        const o=div('cpAttrs');
        for(const [k,n] of Object.entries(ATTRS)){
          const a=div('cpAttr',b(n),meter(stats[k]/120),num(stats[k]));
          if(k===p.task.attr&&p.skill())a.classList.add('trained');o.append(a);
        }
        add(o);
        const worn=Object.values(d.gear.worn).map(k=>GEAR[k].name).join('・');
        add(button('cpSchedule cpEquipment',()=>goto('gear'),div('',b('比賽裝備'),sm(worn||'隊發球鞋、護膝、護腕')),b('試穿 ›')),
          button('cpSchedule cpDetail',()=>goto('ability'),div('',b('等級與能力來源'),sm('跑動、跳躍、撲救省力 '+savingAt(lv.lv)+'%')),b('明細 ›')));
        const task=p.task;
        add(button('cpFocus',()=>goto('skill'),div('',sm('下場分工'),b(task.n)),div('',b(taskName(task)),sm('專長 '+starText(p.skill()))),b('›')));
        add(button('cpSchedule',()=>launch(t.io.makeover),div('',b('球員造型'),sm('五官、髮型、身材和收藏')),b('捏臉 ›')));
        add(row('下一步'),button('cpSchedule',()=>{back();t.map();},div('',b(t.quest[0]),sm(t.quest[1])),b('地圖 ›')));
        if(d.active){const q=DEALS[d.active];add(button('cpSchedule',()=>goto('deal'),div('',b(q.n),sm(q.t)),b(d.deals[d.active].n+' / '+q.target)));}
        foot(navLink('train','成長　'+pt+' 點'),button('cpWhite cpWardrobe',()=>launch(cb=>wardrobe(t,cb)),'外出衣櫥'));break;
      }
      case 'trial':{
        add(compare(p.up(growth).me,()=>snd.tap(),opts=>showTryout(W,save,opts)));
        foot(navLink('train','使用成長點'),navLink('ability','回到明細','cpWhite'));break;
      }
      case 'ability':{
        const g=growth.up().me,now=savingAt(lv.lv);
        add(row('等級與能力來源',pill('Lv.'+lv.lv)),
          button('cpSchedule cpCompare',()=>goto('trial'),div('',b('同球比較'),sm('試加能力點，慢放比較動作和彈勁')),b('試打 ›')),
          div('cpItem',b('跑動、起跳、撲救省力 '+now+'%'),sm(lv.top?'已達最高等級。體力恢復速度維持不變。':
            '再拿 '+(lv.need-lv.xp)+' XP 升級。'+(lv.lv<TREE_CAP?'下一級省力 '+(now+1)+'%，另得 1 點成長點數。':'成長點數與省力已滿，升級仍可縮小對戰差距。'))),
          div('cpItem',b('對戰等級　最高 99 級'),sm('對手的等級隨賽程固定。高出 7 級，完美時機放寬 36%，對手合攔較慢。低 7 級則縮短 40%，對手追防更快。再大的差距也能靠落點與時機取勝。')),
          sm('表中是滿體力時的常態值，上限 120。入場還要看當日狀態、搭檔和體力。'));
        const grid=div('cpBreakdown');
        const fmt=n=>n?'+'+Number(n.toFixed(1)):'–';
        grid.append(...['能力','基礎','成長','專長','裝備','常態'].map(b));
        for(const [k,n] of Object.entries(ATTRS)){
          const bonus=Object.values(d.gear.worn).map(id=>GEAR[id]).find(a=>a.stat===k);
          grid.append(b(n),el('span','',Math.round(me[k]*100)),el('span','',fmt(g[k]*100)),
            el('span','',fmt(p.task.attr===k?p.skill()*2.5:0)),el('span','',fmt(bonus?.pts)),b(stats[k]));
        }
        const mate=PARTNER.me,m=measure(me,p.up(growth).me),cm=x=>(x*100).toFixed(1)+' 公分';
        add(grid,sm('各欄獨立四捨五入。'+(g.sta?'耐力訓練另減少消耗，不列入六項能力。':'')),
          div('cpItem',b('理想起跳　打點估算'),
            wide('扣球',cm(m.spike)),wide('跳發',cm(m.serve)),wide('攔網最高點',cm(m.block)),
            wide('起跳到扣球','約 '+Math.round(m.ms)+' 毫秒'),
            sm('按滿體力、正常托球估算，不含慢動作。起跳時機和球路會改變實際接觸點。'),
            sm('想看攔網再變線，要在蓄滿或放手前改方向。彈跳不延長蓄力或完美判定時間。')),
          div('cpItem',b('能力怎麼影響動作'),
            sm('力量　扣球時轉肩、揮臂與出球速度。'),
            sm('彈勁　看球第一次觸地後的反彈速度。陡扣彈得較高，平快球向前竄。沙地會吸收更多力道。'),
            sm('接球　降低重心緩衝，減少重扣造成的後退。'),
            sm('速度　補位、助跑和追球能趕到的距離。'),
            sm('攔網　伸手高度、壓網時機和手臂回震。'),
            sm('發球　跳發揮臂與球速，飄球的偏移。'),
            sm('耐力　減緩跑跳與撲救的消耗，疲勞時呼吸會變重。')),
          div('cpItem',b('搭檔　'+(PLAYERS[mate]?.name||'尚未配對')),
          sm('兩人同時在場，每有一人學會默契，兩人各項能力就多 3 點。換下場後暫停計算。')),
          sm('體力以十分位更新，低於五成會影響下一球表現。換人、暫停或賽後回宿舍都能恢復。'));
        foot(navLink('train','使用成長點'),navLink('gear','比賽裝備','cpWhite'));break;
      }
      case 'gear':{
        const {worn,have}=d.gear,got=worn[slot]||null,key=trialKey===undefined?got:trialKey;
        const tryOn={...worn,[slot]:key},item=GEAR[key],wearing=key===got;
        const known=!key||have.includes(key),open=known||item.test(p,growth);
        const can=known||open&&growth.d.money>=item.cost;
        if(!W.kitFocus)changeFit(W.hero.c,null);
        if(W.kitFocus!==slot){W.portraitTurn=slot==='wrist'?1.05:.38;W.kitFocus=slot;W.cut=true;}
        matchGear(W.hero.c,tryOn);
        bio.replaceChildren(div('cpFitting',b(SLOTS[slot]+'試穿'),sm(wearing?'已穿著':'預覽中')));
        const tabs=div('cpSlots');
        for(const [k,name] of Object.entries(SLOTS)){
          const a=button(k===slot?'on':'',()=>{snd.tap();slot=k;trialKey=undefined;feedback='';draw();},b(name),sm(GEAR[worn[k]]?.name||'隊發'));
          a.dataset.slot=k;a.setAttribute('aria-pressed',k===slot);tabs.append(a);
        }
        const choices=div('cpOptions');
        for(const id of [null,...Object.keys(GEAR).filter(k=>GEAR[k].slot===slot)]){
          const q=GEAR[id],owned=!q||have.includes(id);
          const a=button('cpPick'+(id===key?' on':''),()=>{snd.tap();trialKey=id;feedback='';draw(true);},
            el('i'),b(q?q.name:'隊發款'),sm(q?ATTRS[q.stat]+' +'+q.pts:'無加成'),
            el('span','',got===id?'穿著中':owned?'已擁有':q.cost+' 萬'));
          a.dataset.item=id||'standard';a.setAttribute('aria-pressed',id===key);
          a.style.setProperty('--stripe',q?.color||'#455c78');a.style.setProperty('--lining',q?.ink||'#def1ff');choices.append(a);
        }
        const later=p.ratings(growth,tryOn).stats;
        const delta=Object.keys(ATTRS).filter(k=>stats[k]!==later[k]).map(k=>ATTRS[k]+' '+stats[k]+' → '+later[k]).join('　');
        const hint=!open?'解鎖條件　'+item.need:!can?'還差 '+(item.cost-growth.d.money)+' 萬經費':
          !known?'購買後剩 '+nfmt(growth.d.money-item.cost)+' 萬。永久持有，可換回隊發款。':
          '裝備套用於生涯比賽。更換外出穿搭不影響能力。';
        const gain=measure(me,p.up(growth,tryOn).me).spike-measure(me,p.up(growth).me).spike;
        const example=Math.abs(gain)>.0001?'　扣球打點 '+(gain>0?'+':'')+(gain*100).toFixed(1)+' 公分':'';
        const note=div('cpKitNote',b(feedback||delta||(wearing?'選一件試穿，看看能力變化':'常態能力不變')),sm(hint+example));
        note.setAttribute('role','status');
        add(row('比賽裝備',sm('經費 '+nfmt(growth.d.money)+' 萬')),tabs,choices,note);
        const choose=button('cpPrimary cpEquip',()=>{
          const ok=equip(p,growth,slot,key,!known);
          feedback=ok?'已換上'+(item?.name||'隊發')+SLOTS[slot]:'未能儲存，經費與裝備已保留。';
          if(ok){trialKey=undefined;snd.stamp?.(4);}
          draw();
        },wearing?'已穿著':!open?'尚未解鎖':!can?'經費不足':known?'換上':'購買並穿上 · '+item.cost+' 萬');
        choose.disabled=wearing||!can;
        foot(choose,navLink('player','回球員','cpWhite'));break;
      }
      case 'train':{
        add(button('cpSchedule',()=>goto('ability'),div('',b('Lv.'+lv.lv+'　體力消耗 −'+savingAt(lv.lv)+'%'),sm('適用於跑動、起跳與撲救')),b('查看明細 ›')));
        add(row('花費點數',sm('剩餘 '+pt+' 點')),navLink('trial','同球比較　查看加點前後的表現 ›','cpWhite cpCompare'));
        for(const [r,n] of Object.entries(ROUTES)){
          const i=growth.next('me',r),set=route('me',r),s=set[i];
          const c=div('cpItem',row(n,pill((i<0?set.length:i)+' / '+set.length)));
          if(s){
            const can=growth.can('me',r,i), f=button('cpDo',()=>{if(growth.learn('me',r,i)){snd.stamp?.(4);draw(true);}},s.cost+' 點　學習');
            f.disabled=!can;f.dataset.learn=r;c.append(div('cpBetween',div('',b(s.n+(s.v?' +'+Math.round(s.v*100):'')),sm(s.s==='jump'?jumpGain(me.jump+p.up(growth).me.jump,s.v):s.v?describe(p.up(growth).me,s.s,s.v*100):s.t)),f));
          }else c.append(sm('這條路線已學完'));
          add(c);
        }
        add(sm('到球隊訓練可查看整條路線，或退回已花的點數。'));
        foot(navLink('player','我的能力'),button('cpWhite',()=>launch(t.io.locker,'me'),'完整路線'));break;
      }
      case 'skill':{
        add(seasonLevel(p),row('選擇分工',sm('完成兩次，專長升一級')));
        for(const [k,q] of Object.entries(TASKS)){
          const v=p.skill(k),n=d.mastery[k]||0;
          const a=button('cpItem cpTask'+(k===d.job?' chosen':''),()=>{changeFocus(t,k);draw(true);},
            row(q.n,...(k===JOB[save.d.me.spot]?[pill('本職')]:[]),sm(taskName(q))),sm(q.tip),
            div('cpFootnote',b(starText(v)),sm(ATTRS[q.attr]+' +'+v*2.5+'　已完成 '+n+' 次'),b(k===d.job?'已選擇':'選擇')));
          a.dataset.job=k;add(a);
        }
        add(sm('僅上場時套用選中的專長。每次完成分工獲得 '+(p.role>=3?24:14)+' 經驗。'));
        foot(navLink('player','回到球員'),button('cpWhite',()=>target('hall'),'前往練球'));break;
      }
      case 'league':{
        add(row('街頭巡迴',sm('進度 '+p.stars+' / 18')),meter(p.stars/18),sm('在場邊找 PK 招牌。每座球場連過三關後，可繼續挑戰來訪的職業隊。'));
        const grid=div('cpGrid');
        for(const k of CIRCUIT){
          const id='pk-'+k, v=d.visits[k],s=STOPS[k],f=p.fixture(k),open=W.cast.has(id);
          const q=button('cpGround',()=>{back();t.map(id);},
            div('cpStrip',b(s.n),sm(starText(v.step))),b(open?f.stage:LOCK[k]),sm(open?GOALS[f.goal].n:'尚未開放'),sm(open?TEAMS[f.team].name+'　›':''));
          q.dataset.court=k;q.style.setProperty('--court',s.c);q.style.setProperty('--ink',s.ink);q.disabled=!open;grid.append(q);
        }
        add(grid);
        foot(button('cpPrimary',()=>{back();t.map();},'查看地圖'),button('cpWhite',()=>target(W.cast.has('park-pair')?'park-pair':'pk-plaza'),W.cast.has('park-pair')?'公園約練':'廣場約戰'));break;
      }
      case 'deal':{
        add(row('贊助邀約',sm('球迷 '+nfmt(d.fans))),sm('一次履行一份合約，換約可保留進度。達標後自動領取經費與球迷獎勵。'));
        for(const [id,q] of Object.entries(DEALS)){
          const a=d.deals[id],on=id===d.active;
          const ok=d.fans>=q.need, pick=button('cpDo',()=>{if(p.choose(id)){snd.card(.5);draw(true);}},a.paid?'已完成':on?'履約中':ok?'簽約':'球迷 '+q.need);
          pick.disabled=!ok||a.paid||on;pick.dataset.deal=id;
          add(div('cpItem'+(on?' chosen':''),div('cpBetween',div('',b(q.n),sm(q.t)),pick),
            meter(a.n/q.target),wide('經費 +'+q.reward+' 萬　球迷 +'+q.bonus,a.n+' / '+q.target),
            ...(id==='local'&&a.courts.length?[sm(a.courts.map(trial).join('、'))]:[])));
        }
        foot(button('cpPrimary',()=>{back();t.map();},'找下一場球'),navLink('skill','調整分工','cpWhite'));break;
      }
      case 'films':{
        const movies=t.io.encore.entries();
        add(row('過場回放',pill(movies.length+' 段'),sm('依最近解鎖排序')));
        for(const [i,m] of movies.entries()){
          const scene=m.source,choice=scene.answer||(
            scene.kind==='work'?WORK[scene.ch]?.a[scene.option]?.t:
            scene.kind==='friend'?FRIENDS[scene.ch]?.find(f=>f.k===scene.mate)?.a[scene.option]?.t:
            scene.kind==='event'?m.shots[0].line:null);
          const mark=scene.retried?'再戰':['win','loss','defend'].includes(scene.kind)?'':
            scene.won===false?'落敗':scene.won===true?'勝利':'';
          const title=[m.crest,m.title,mark].filter(Boolean).join('　');
          const show=button('cpSchedule cpReel',async()=>{
            if(t.io.encore.playing)return;
            snd.start();await t.io.encore.play(scene,true);W.cut=true;
          },div('',b(title),sm(choice||m.shots.find(s=>s.line)?.line||'')),b('▶'));
          show.setAttribute('aria-label','重播　'+title);show.dataset.reel=i;
          add(show);
        }
        if(!movies.length)add(div('cpItem',b('還沒有片段'),sm('看完故事或章節後，就可以在這裡重播。')));
        foot(navLink('diary','回到紀錄'));break;
      }
      case 'diary':{
        if(t.io.encore){
          const link=navLink('films','過場回放　'+t.io.encore.entries().length+' 段　›','cpPrimary');
          link.dataset.reels='open';add(link);
        }
        add(row('個人累計',sm('最長連勝 '+d.best+' 場')),statLine(d.totals,Object.keys(SCOREKEYS)));
        if(t.done)add(wide('衛冕戰勝場',d.defenses+' 場'));
        add(row('最近十場',sm('最新在上方')));
        if(!d.diary.length)add(div('cpItem',b('還沒上場'),sm('完成第一場比賽後，這裡會留下妳的表現。')));
        for(const r of d.diary){
          const q=TASKS[r.job];
          add(div('cpItem cpRecord',div('cpBetween',b((r.won?'勝　':'負　')+TEAMS[r.team].name),sm(r.defense?'衛冕戰':trial(r.court)),num(r.score.join(' : '))),
            div('cpPerformance',div('cpGrade',b(r.grade)),statLine(r.stats)),
            bestShots(r)?sm('最快球速　'+bestShots(r)+' km/h'):null,
            wide(q?.n||'表現',q?(r.met?'達成　':'')+q.label+' '+r.stats[r.job]+'/'+q.goal:''),
            sm('球迷 +'+r.fans+'　教練信任 +'+r.trust+(r.deal?'　'+DEALS[r.deal].n+'履約':''))));
        }
        foot(navLink('player','回到球員'),button('cpWhite',()=>launch(t.io.album),'圖鑑相簿'));break;
      }
      case 'people':{
        const a=activeSide(t.S),select=el('select','peopleSelect');
        select.setAttribute('aria-label','球隊');
        for(const team of ['',...new Set(people.map(teamFor))]){
          const opt=el('option','',team?TEAMS[team].name:'全市球員　'+people.length+' 人');
          opt.value=team;select.append(opt);
        }
        select.value=group;
        select.onchange=()=>{group=select.value;feedback='';draw();};
        add(row('球友的約定',pill(routeCount(t.S)+' / 154')),select);
        if(feedback)add(div('cpItem',b(feedback)));
        if(a){
          const {k,rule,p}=a;
          const note=p.ready?'約定達成，去赴約 ›':rule[0]+'　'+(p.tally||0)+' / '+rule[1];
          add(button('cpSchedule cpPeople active',()=>meeting(k),div('',b(PLAYERS[k].name+'　'+STORIES_BY_PLAYER[k][0]),sm(note)),b(p.ready?'赴約 ›':'重選 ›')));
        }
        add(sm('每人兩種選擇。本人上場後全隊的表現都算。換人約練會保留原進度，改選另一條路才重新計算。'));
        for(const k of people){
          if(group&&teamFor(k)!==group||a?.k===k)continue;
          const p=sideData(t.S,k),n=p.done===3?2:p.done>0?1:0,who=PLAYERS[k];
          const btn=button('cpSchedule cpFriend',()=>meeting(k),face(k),div('',b(who.name+'　'+who.pos),
            sm(TEAMS[teamFor(k)].short+'　'+STORIES_BY_PLAYER[k][0])),b(n===2?'重溫':p.chosen!=null?'續約':n+' / 2'));
          btn.dataset.cast=k;add(btn);
        }
        foot(navLink('more','球隊'),button('cpWhite',()=>{back();t.map();},'去球場'));break;
      }
      case 'more':{
        add(peopleLink());
        const mate=PARTNER.me, z=PLAYERS[mate];
        add(row(team.name,sm('經費 '+nfmt(growth.d.money)+' 萬')));
        if(z)add(div('cpItem',div('cpBetween',div('cpDuo',face(mate),div('',b('搭檔　'+z.name),sm('同場 '+(d.partnered[mate]||0)+' 次　默契 '+bond.lv(mate)+' / '+HEARTS.length))),
          button('cpDo',()=>W.cast.has('park-pair')?target('park-pair'):launch(t.io.locker,mate),W.cast.has('park-pair')?'去約練':'搭檔路線')),meter(bond.part(mate))));
        add(row('街頭三人組',sm('點選隊友調整出賽陣容')));
        const friends=div('cpTrio');
        for(const k of t.S.trio){
          const a=button('cpPerson',()=>k==='me'?goto('player'):selectMate(k),face(k),div('',b(PLAYERS[k].name),sm(PLAYERS[k].pos+' '+Math.round(t.sta(k)*100)+'%')));
          a.dataset.who=k;friends.append(a);
        }
        add(friends);
        const q=div('cpTools');
        for(const [n,f] of [['排先發',()=>launch(t.io.six)],['球隊訓練',()=>launch(t.io.locker)],['圖鑑相簿',()=>launch(t.io.album)],
          ['難度　'+({easy:'輕鬆',normal:'普通',hard:'地獄'}[save.d.lv]||'普通'),()=>{const L=['easy','normal','hard'];save.d.lv=L[(L.indexOf(save.d.lv)+1)%3];save.put();draw(true);}],
          ['聲音　'+(save.d.snd?'開':'關'),()=>{t.io.sound();draw(true);}],['休息補給',()=>target('cart')]])q.append(button('',f,n));
        add(q);
        foot(button('cpPrimary',()=>target('hall'),'前往球館'),button('cpWhite',()=>{back();t.leave();t.io.home();},'回標題畫面'));break;
      }
    }
    page.scrollTop=scroll;
  }
  function selectMate(k){
    const i=t.S.trio.indexOf(k);if(i<1)return;
    page.replaceChildren(row('替換 '+PLAYERS[k].name,sm('選擇出賽隊友')));
    for(const q of HOME.filter(a=>!t.S.trio.includes(a))){
      const a=button('cpItem cpBetween',async()=>{
        if(R.dataset.loading)return;R.dataset.loading='1';
        try{
          const next=[...t.S.trio];next[i]=q;await W.trio(next,null,W.hero.p.yaw);
          t.S.trio=next;t.keep();t.refresh();snd.card(.6);draw();
        }finally{delete R.dataset.loading;}
      },div('cpDuo',face(q),div('',b(PLAYERS[q].name),sm(PLAYERS[q].pos+'　LV. '+growth.at(q).lv))),b('體力 '+Math.round(t.sta(q)*100)+'%'));
      a.dataset.swap=q;page.append(a);
    }
    footer.replaceChildren(navLink('more','取消替換'));page.scrollTop=0;
  }
  draw();
}
const LOCK={park:'第二章開放',river:'第三章開放',roof:'第四章開放',hill:'第五章開放',beach:'第六章開放'};


// The city is drawn in court metres. There is no straight line through a shop:
// the yellow trail and the Walk button share a route planner, including lifts.
const districts=[
 ['hill','坡道',-66,-33,'#ad533d'], ['work','公司',-31,-32,'#50698a'], ['hall','球館',9,-34,'#007797'],
 ['homes','住宅',41,36,'#935733'], ['shops','商店街',-23,39,'#d84934'], ['plaza','廣場',12,40,'#c35421'],
 ['park','公園',-65,36,'#23804e'], ['river','河堤',-9,82,'#007a76'], ['beach','海灘',69,43,'#1364a2']
];
function mapArt(t,select,target,stop,locked,selected){
  const W=t.io.world,P=W.hero.p,onRoof=P.x>150;
  const ns='http://www.w3.org/2000/svg', svg=document.createElementNS(ns,'svg');
  const add=(tag,o,n,parent=svg)=>{
    const a=document.createElementNS(ns,tag);
    for(const k in o)a.setAttribute(k,o[k]);
    if(n!=null)a.textContent=n;parent.append(a);return a;
  };
  const rect=(x,y,width,height,fill,rx=0)=>add('rect',{x,y,width,height,fill,rx});
  const dot=(cx,cy,r,fill)=>add('circle',{cx,cy,r,fill});
  const road=(d,stroke,width)=>add('path',{d,fill:'none',stroke,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round'});
  const paint=(d,fill)=>add('path',{d,fill});
  const tree=(x,y,i)=>{
    dot(x+.6,y+.85,1.97,'#518f7c');dot(x,y,1.92,i%4?'#61aa73':'#f7938f');
    dot(x-.56,y-.65,.99,i%4?'#a2d971':'#ffcead');
  };
  svg.setAttribute('viewBox','-88 -47 180 145');svg.setAttribute('class','cpArt');
  rect(-88,-47,180,145,'#47b5d7',5);
  paint('M-88 -41Q-88 -47 -82 -47H77C89 -19 74 0 83 23S77 61 84 91H-88Z','#b5eff2');
  paint('M-88 -41Q-88 -47 -82 -47H75C85 -19 72 0 80 23S75 61 82 89H-88Z','#fff5df');
  rect(-86,-45,36,40,'#ddb493',4);rect(-49,-45,102,41,'#c6dde4',2);
  rect(-86,4,49,45,'#91ce8f',3);rect(-36,4,27,45,'#f0af8a',2);
  rect(-8,4,38,45,'#f4d49d',2);rect(-87,56,140,31,'#8bcd9e',2);
  paint('M53 -45H73C76 -20 71 0 78 24S73 61 80 87H53Z','#ffe49b');
  for(let k=0;k<8;k++){
    const z=-35+k*16;
    road(`M86 ${z}q-1 3 0 6M90 ${z+4}l-.4 2`,'#acf3f4',.86);
    road(`M${k*22-83} 94h10`,'#8ce3e8',1.1);
  }
  paint('M-85 -6L-62 -42H-49V-28L-70 -7Z','#caa28e');
  road('M-50 0V11L-52 21L-50 51M-52 12L-67 11L-78 14M-22 4V60L-19 66M18 52V63L6 66M-50 37L-42 40L-36 40','#fff4dc',3);
  const street='M-85 0H53 M36 0V52 M-85 53H53';
  road(street,'white',8);road(street,'#8298ad',5);
  road(street,'#fbfdfd',.52).setAttribute('stroke-dasharray','2 2');
  for(const x of [-50,-22,10])for(let n=0;n<4;n++)rect(x-2.55+1.5*n,-2.4,.88,4.8,'#fff');
  // Roofs, market awnings and the concourse have the same silhouettes as
  // the buildings seen at street level. Lettering remains flat for legibility.
  function roof(x,z,w,h,c){
    rect(x+1.2,z+2.5,w,h,'#11194124',1);
    rect(x,z,w,h+1.7,'#6486a3',1);rect(x,z,w,h,'#fff9ed',1);
    rect(x+.5,z+.5,w-1,h-1,c,.8);
    rect(x+w*.15,z+.6,w*.7,h*.29,'#ffffff52');
  }
  roof(-41,-36,19,24,'#77a3c6');roof(-47,-29,6,17,'#809eba');
  for(const x of [-14.7,21.8])roof(x,-33,12,20,'#3f78a5');
  roof(-6.2,-38,32.6,24,'#4f82aa');
  for(let i=0;i<5;i++)rect(-5+i*6,-28,4.7,14,'#8ec4d9');
  rect(-1,-14,22,4.6,'#16294e',1);dot(10,-17,5.8,'#153769');dot(10,-17,5.1,'#fff6d5');
  paint('M5 -17L8 -21.7L15 -17L11 -16L8 -19Z','#ff6342');
  paint('M6 -14L9 -17L14.6 -15L11 -12.1Z','#3b7fba');
  for(let i=0;i<5;i++)for(const x of [-35,-18]){
    const y=6+i*8.3;roof(x,y,8,6.5,['#4a6591','#cf6a51','#239699'][i%3]);
    const a=x===-35?x+6.7:x-.6;
    for(let k=0;k<6;k++)rect(a,y+.2+k,2.3,1,k%2?'#ffedce':'#e14e38');
  }
  for(let i=-3;i<5;i++)for(const x of i<0?[36,44]:[42]){
    roof(x,i*9+5,7,6,['#e78561','#5c90bd','#529b94'][(i+3)%3]);
  }
  for(let i=0;i<17;i++){
    tree(-82+i*4.3,58+1.1*Math.sin(i*3),i);
    if(i<9)tree(-81,9+i*4.25,i);
    if(i<6)tree(-57+i*3.1,7+Math.sin(i),i+1);
    if(i<8)tree(26,9+i*4.96,i);
  }
  dot(-44,19,5.4,'#e4f1d3');dot(-44,19,4.55,'#5cbbd5');
  road('M-47 19Q-44 14 -41 19M-45 21H-42','#ddf8fc',.71);
  roof(-47,28,7,5,'#448275');
  for(const [x,z,col] of [[-65,-21,'#dc7962'],[12,29,'#28a6b8'],[-62,31,'#4aa06e'],[-8,73,'#db9853'],[67,31,'#edb45a']]){
    rect(x-7.5,z-13.2,15,26.4,'#fff',.7);
    rect(x-6.9,z-12.6,13.8,25.2,col,.5);
    road(`M${x-4.5} ${z-9}h9v18h-9ZM${x-6.9} ${z}h13.8M${x-4.5} ${z-3}h9M${x-4.5} ${z+3}h9`,'#fff',.54);
  }
  const coord=target[0]>150?OFFICE:target;
  const cross=onRoof!==(target[0]>150);
  const [px,pz]=onRoof?OFFICE:[P.x,P.z];
  let distance=null;
  if(!locked){
    const end=cross?(onRoof?LIFT:OFFICE):target;
    const path=routeTo(W.town,P.x,P.z,end,cross?1.4:stop?Math.max(.6,reachOf(stop)-.42):.75);
    if(path){
      distance=Math.round(distanceLeft(P,path));
      if(!onRoof&&path.length){
        const d='M'+[[P.x,P.z],...path].map(q=>q.join(' ')).join('L');
        road(d,'#12466b',2.88);road(d,'#fff6bf',1.8);
        road(d,'#ff6b22',1.5).setAttribute('stroke-dasharray','2 2');
      }
    }
  }
  const mark=locked?null:coord;
  for(const [id,name,x,y,c] of districts){
    const lock=!!LOCK[id]&&!t.opened.includes(id),active=id===selected;
    const w=name.length*6+8, h=14;
    // Select the closest position that doesn't cover the player or pin.
    const clash=(a,b)=>Math.abs(x-a)<w*.5+4.6&&Math.abs(y-b)<h*.5+5;
    const up=y>17;
    const dy=clash(px,pz)||(mark&&clash(mark[0],mark[1]))?(up?-15:15):0;
    const a=add('g',{transform:`translate(${x} ${y+dy})`,class:'cpDistrict',role:'button','aria-label':name,tabindex:0,'aria-pressed':active});
    add('rect',{x:-w*.5-1,y:-11,width:w+2,height:22,fill:'transparent'},null,a);
    add('rect',{x:-w*.5,y:-h*.5+1.25,width:w,height:h,rx:3,fill:'#1e3a5466'},null,a);
    add('rect',{x:-w*.5,y:-h*.5,width:w,height:h,rx:3,fill:lock?'#61738b':c,stroke:active?'#ffd757':'#fff','stroke-width':active?1.7:.9},null,a);
    add('text',{y:2.16,'text-anchor':'middle',fill:'#fff'},name,a);
    if(lock)add('path',{d:'M-2.6 -9V-11Q0 -16 2.6 -11V-9M-4 -10H4V-5H-4Z',fill:'#657080',stroke:'#fff','stroke-width':.96},null,a);
    a.onclick=()=>select(id);a.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(id);}};
  }
  if(mark){
    const [x,z]=mark;
    dot(x,z,4.4,'#fff');dot(x,z,3.26,'#eb4626');dot(x,z,1.12,'#fff');
  }
  add('circle',{cx:px,cy:pz,r:4.15,fill:'#fff',stroke:'#163366','stroke-width':.7,'pointer-events':'none'});
  add('path',{transform:`translate(${px} ${pz}) rotate(${-W.turn*180/Math.PI})`,d:'M0 3.54L-2.86 -2.69L0 -1.32L2.86 -2.69Z',fill:'#1e4cbb','pointer-events':'none'});
  let note=locked?LOCK[selected]:cross?'經公司電梯':distance==null?'點選地區':distance?'步行 '+distance+' 公尺':'已抵達';
  if(onRoof&&!cross)note=distance?'天台 '+distance+' 公尺':'在天台';
  return {svg,note};
}

const districtOf=(t,g)=>{
  if(!g)return 'plaza';
  if(g.role==='court')return g.court==='roof'?'work':g.court;
  if(g.id==='sleep')return 'homes';
  if(g.id==='lift'||g.id==='liftB'||g.at[0]>150)return 'work';
  if(g.id==='hall')return 'hall';
  if(g.role==='gate')return ({st_shop:'shops',st_park:'park',st_run:'river',st_work:'work',st_slope:'hill',st_sand:'beach'})[g.team]||g.court;
  const [x,z]=g.at;
  return AREAS.find(a=>a.id!=='roof'&&a.r[0]<=x&&x<a.r[2]&&a.r[1]<=z&&z<a.r[3])?.id||'plaza';
};
export function atlas(t,focusId){
  const {world:W,$,snd}=t.io,B=$('tMap');
  if(W.mode!=='walk'||!t.S.st)return;
  W.stopGuide();W.mode='note';W.mapOpen=true;W.ui();W.stick.x=W.stick.y=0;W.stick.id=W.look.id=null;W.knob();W.keys={};
  const close=()=>{B.className='hide';B.replaceChildren();W.mapOpen=false;W.mode='walk';W.calm=1;W.ui();};
  const hero=W.hero.p;
  const goal=t.mainStop(), main=W.cast.get(goal),base=W.cast.get(focusId)||main;
  let id=districtOf(t,base),g=base,mode='places';
  const view=div('cpMapPane'),list=div('pg cpMapList'),tabs=div('cpMapTabs'),body=div('cpMapBody',view,div('cpMapIntro',tabs,list));
  const top=div('cpMapTop',button('cpBack',()=>{snd.tap();close();},'‹　返回'),b('港灣市'),sm('第 '+(t.S.day||1)+' 天・'+t.pro.daypart));
  B.className='city';B.replaceChildren(top,body);
  function set(k,item){snd.tap();id=k;g=item;mode='places';draw();}
  const travel=k=>{close();t.travel(k);};
  const walk=k=>{close();t.navigate(k);};
  const origin=k=>AREAS.find(x=>x.id===k);
  const flag=g=>{
    const zone=districtOf(t,g);
    let title=g.name, note=origin(zone)?.n;
    if(g.role==='court')note=GOALS[t.pro.fixture(g.court).goal].n;
    else if(g.id===goal)note='主線　'+t.quest[1];
    else if(g.role==='info')note='對手情報';
    else if(g.kind==='foe')note=GOALS[g.goal]?.n||'三對三';
    const icon=g.id===goal?'！':{court:'PK',practice:'練',bench:'休',info:'？',friend:'友',work:'友'}[g.role]||({foe:'戰',door:'›'}[g.kind]||'•');
    const cross=(hero.x>150)!==(g.at[0]>150);
    const a=button('cpSpot'+(g.id===goal?' main':''),()=>walk(g.id),pill(icon),div('',b(title),sm(note)),
      b(cross?'搭電梯 ›':'走去 ›'));
    a.dataset.go=g.id;return a;
  };
  function draw(){
    const area=origin(id),locked=!!LOCK[id]&&!t.opened.includes(id);
    const q=button('cpMain',()=>main?walk(goal):set('hall'),div('',sm(t.quest[0]),b(t.quest[1])),b('前往 ›'));
    const person=g&&W.where(g);
    const at=person?[person.x,person.z]:g?.at||(id==='work'?[-31.5,-3.4]:area.at);
    const {svg,note}=mapArt(t,set,at,g,locked,id);
    view.replaceChildren(q,svg,div('cpLegend',sm('▲ 妳的位置'),sm('● 目的地'),sm(note)));
    const keys={places:'地點',games:'約戰',friends:'相遇',rank:'排名'};
    tabs.replaceChildren(...Object.entries(keys).map(([k,n])=>button(k===mode?'on':'',()=>{mode=k;snd.tap();draw();},n)));
    list.replaceChildren();
    const values=[...W.cast.values()].filter(q=>q.id!=='liftB'||hero.x>150);
    if(mode==='places'){
      const go=button('cpDo',()=>travel(id),locked?LOCK[id]:'快速移動');
      go.disabled=locked;go.dataset.travel=id;
      list.append(row(area.n,go));
      const pool=values.filter(q=>districtOf(t,q)===id).sort((a,b)=>(b===g)-(a===g)||(b.id===goal)-(a.id===goal));
      for(const item of pool)list.append(flag(item));
      if(!pool.length)list.append(div('cpHint',locked?'推進主線，和街坊球隊打完約定的比賽就會開放。':'這一區暫時沒有人約球，去其他地方看看吧。'));
    }else if(mode==='rank'){
      list.append(row('企業女子排球聯賽',sm('第 '+t.rank+' 名')));
      t.table().forEach((a,i)=>{const e=wide(i+1+'　'+a.n,a.us?'我的球隊':'');e.classList.toggle('home',!!a.us);list.append(e);});
    }else{
      const all=values.filter(a=>mode==='games'?a.kind==='foe'||a.role==='court'||a.id==='park-pair':a.kind==='talk'||a.kind==='item'||['bench','cart','sleep','shop'].includes(a.role));
      for(const item of all)list.append(flag(item));
    }
    list.scrollTop=0;
  }
  draw();
}
