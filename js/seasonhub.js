// Portrait-only club diary and match room. The town stays resident behind
// this page, and its animation loop goes idle while the page owns input.
import {formats,describe,nextFormat,resumeOf,setLabel} from './series.js';
import {levelLabel,encounter} from './match-level.js';
import {epilogueSeason} from './closings.js';
import {face} from './faces.js';
import {PLAYERS} from './config.js';
import {PLAN} from './league.js';
import {club,ROUNDS,leaders,prizes} from './season.js';
import {CLUBS} from './career.js';

function el(tag,cls,...items){
  const e=document.createElement(tag);e.className=cls;
  e.append(...items.filter(x=>x!=null));return e;
}
const block=(c,...a)=>el('div',c,...a),small=n=>el('small','',n),b=n=>el('b','',n);
const num=n=>el('strong','',n);
function button(cls,id,action,...a){
  const n=el('button',cls,...a);n.type='button';n.dataset.season=id;n.onclick=action;return n;
}
function badge(id){
  const t=club(id),e=el('span','ssShield',t.short.slice(0,1));
  e.style.setProperty('--stripe',t.col.acc);e.style.setProperty('--crest',t.col.dark);return e;
}
const digits=n=>String(n).padStart(2,'0');
const points=g=>g.score.join(' – ');
const full=id=>club(id).name;
const short=id=>club(id).short;
const who=k=>PLAYERS[k]?.name??'—';
const avatar=k=>face(k,'ssFace');
const title=(n,more='')=>block('ssSection',b(n),small(more));
const label=(name,val)=>block('ssNumber',num(val),small(name));
const byId=id=>prizes.find(([k])=>k===id)?.[1]||'';
const tabs={home:'賽前室',table:'戰績',league:'個人榜',career:'年鑑',market:'合約'};
const termText=n=>n>=5?'先發競爭':n>=1?'穩定輪替':'從替補出發';
const result=(g,team)=>g.a===team?g.score[0]>g.score[1]:g.score[1]>g.score[0];
const playerRow=(key,line,value)=>block('ssPlayer',avatar(key),block('ssFlex',b(who(key)),small(line)),num(value));
function gameLine(g,team){
  const h=g.a===team,v=g.b===team;
  const line=block('ssMatch'+(h||v?' mine':''),badge(g.a),b(short(g.a)),num(g.score?points(g):'VS'),b(short(g.b)),badge(g.b));
  if(g.sets?.length)line.append(small(g.sets.map(p=>p.join('–')).join('　')));
  return line;
}
function tableCard(table,team){
  const box=block('ssTable',block('ssTr labels',small('名次'),b('球隊'),b('勝'),b('敗'),b('得失分差')));
  for(const [i,a] of table.entries()){
    box.append(block('ssTr'+(a.id===team?' self':''),num(i+1),
      block('ssTeam',badge(a.id),b(full(a.id))),b(a.w),b(a.l),b((a.diff>0?'+':'')+a.diff)));
  }
  return box;
}
function hoops(medals){
  return block('ssCard',...medals.map(q=>playerRow(q.key,short(q.team)+' ・ '+byId(q.id),q.value)));
}
function money(c){
  return block('ssNumbers',label('出賽薪資',c.wage),label('每勝獎金',c.bonus),label('簽約金',c.fee));
}
export function seasonHub(t,tab='home',notice=null){
  const {$,world:W,snd,bond}=t.io;
  const root=$('pro'),s=t.season,d=s.d,a=t.pro.d;
  if(W.view||W.mode!=='walk')return;
  W.stopGuide();W.mode='note';W.mapOpen=true;W.ui();W.stick.id=W.look.id=null;W.stick.x=W.stick.y=0;W.knob();W.keys={};
  let busy=false,which=d.days.length,category='points',archive=0,confirm=null;
  const reset=()=>{
    root.replaceChildren();root.className='hide';W.mapOpen=false;W.mode='walk';
    W.calm=1.25;W.cut=true;W.ui();t.banner();t.keep();
  };
  const close=()=>{if(!busy){snd.tap();reset();}};
  const bar=block('ssHeader',button('ssBack','exit',close,'‹　回城鎮'),b('職業球季'),small('第 '+d.year+' 季'));
  const nav=block('ssNav'),content=block('ssContent'),footer=block('ssFooter');
  root.replaceChildren(bar,nav,content,footer);root.className='ss';
  const row=(...a)=>content.append(...a);
  const jump=(k)=>{if(busy)return;snd.tap();tab=k;confirm=null;notice=null;draw();};
  const dock=(label,action,id='advance')=>footer.replaceChildren(button('ssPlay',id,action,b(label),el('span','','›')));
  const busyLine=txt=>footer.replaceChildren(block('ssBusy',txt));
  const play=async()=>{
    if(busy)return;
    snd.start();busy=true;busyLine('正在確認本輪名單…');
    try{
      const o=await s.next();
      if(!o){
        if(s.finished)await t.io.encore?.play(epilogueSeason(s));
        busy=false;draw();return;
      }
      reset();
      await t.seasonGame(o);
    }catch(error){
      console.warn('季賽',error);busy=false;
      if(content.isConnected){
        notice='暫時無法進入比賽。請再試一次。';
        draw();
      }
    }
  };
  const team=s.team;
  const renderPress=()=>{
    const q=d.interview;
    row(block('ssPress',small('賽後訪問　／　第 '+q.day+' 場'),
      block('ssReporter',avatar('me'),b(who('me')),num(q.score.join(' – ')),b(short(q.foe))),
      el('h2','',q.head)));
    const ask=block('ssAnswers');
    for(const [i,choice] of q.choices.entries()){
      const effect=choice.fans?'球迷 ＋'+choice.fans:choice.bond?'默契 ＋'+choice.bond:'信任 ＋'+choice.trust;
      ask.append(button('ssReply','answer'+i,async()=>{
        if(d.interview!==q)return;
        const c=s.answer(i,bond);if(!c)return;
        snd.card(.6);notice=c.line+'　'+effect;
        await t.io.encore?.play(epilogueSeason(s,{...c,partner:q.partner}));
        draw();
      },b(choice.text),small(effect+'　›')));
    }
    row(ask);
    footer.replaceChildren(button('ssAlt','later',close,'稍後再回答'));
  };
  const recent=()=>{
    const r=d.last;
    if(r)row(title('上場比賽','第 '+r.day+' 場'),
      block('ssCard',playerRow('me',(r.starter?'先發':r.played?'替補上場':'候補')+'　對 '+short(r.foe)+'　'+r.score.join(' – '),r.grade),
        block('ssNumbers',label('得分',r.stats.points),label('助攻',r.stats.assist),label('接球',r.stats.pass),label('薪資與獎金',r.payment))));
    if(d.media.length){
      const q=d.media[0];row(title('賽後回響','第 '+q.day+' 場'),block('ssCard ssNews',b(q.choice),small(q.line)));
    }
  };
  const renderHome=()=>{
    if(d.interview){renderPress();return;}
    if(s.finished){
      row(block('ssHero ssChamp',small('第 '+d.year+' 季　／　冠軍賽'),gameLine(d.cup,team),
        el('h2','',full(d.cup.winner)+'奪冠'),small('例行賽第 '+(s.table.findIndex(q=>q.id===team)+1)+' 名　・　'+d.starts+' 場先發')));
      row(title('球季獎項','例行賽成績'),hoops(d.medals));recent();
      dock('選擇下季合約',()=>jump('market'),'contracts');return;
    }
    const pair=s.pair,me=s.table.find(q=>q.id===team);
    const standing='第 '+(s.table.findIndex(q=>q.id===team)+1)+' 名';
    const top=s.final?'冠軍賽　／　15 分制':'第 '+digits(s.day+1)+' 輪　／　共 '+ROUNDS+' 輪';
    row(block('ssHero',block('ssEyebrow',small(top),small(s.involved?(pair[0]===team?'主場':'客場'):'決賽')),
      gameLine({a:pair[0],b:pair[1]},team),block('ssHeroInfo',b(s.involved?club(s.rival).tag||CLUBS[s.rival][0]:'例行賽前兩名爭冠'),
        small(s.day?standing+'　'+me.w+' 勝 '+me.l+' 敗':'八隊主客場雙循環'))));
    if(!s.involved){
      row(title('例行賽結束'),tableCard(s.table,team));
      dock('查看冠軍戰結果',play);return;
    }
    const level=encounter(t.io.growth,s.awayId,{fixture:true,season:d.year,final:s.final,round:s.day});
    row(title('對戰等級',levelLabel(level)));
    const paused=resumeOf(t.io.save,s.awayId,{fixture:{token:s.token},season:d.year});
    const rule=paused?'回到'+setLabel(paused)+'　'+(paused.live?.score?.join(' – ')||'局間') : describe(s.best);
    if(s.day===0&&!paused)row(button('ssReply','best',()=>{
      if(!busy&&s.setBest(nextFormat(s.best))){snd.tap();draw();}
    },b(formats[s.best]+'　切換賽制 ↻'),small(rule+'。首戰開始後本季固定。')));
    else row(title(formats[s.best],rule));
    const r=s.rotation();
    const bar=block('ssTrack'),fill=el('i','');fill.style.width=Math.min(100,Math.max(0,r.rating/r.need*100))+'%';bar.append(fill);
    row(title('教練的安排','體力 '+Math.round(100*r.energy)+'%'),
      block('ssCard ssCoach',playerRow('me',r.starter?'對位輪替　'+who(r.standin):'預計換下　'+who(r.standin),r.starter?'先發':'替補'),
        block('ssNumbers',label('輪替評分',r.rating+' / '+r.need),label('教練信任',a.trust),label('本季先發',d.starts)),
        bar,b(r.advice),small('基本 6　信任 '+r.seniority+'　近況 '+r.form+'　練習 '+r.practice+'　合約 '+r.promise+'　疲勞 '+(r.fatigue?'−'+r.fatigue:'0'))));
    row(title('本場分工',t.pro.task.n),block('ssCard ssNews',b(t.pro.task.tip),small(r.starter?'你將從第一球上場。':'開局先指揮全隊。兩隊合計 '+r.early+' 分或落後 2 分時，教練會安排你上場。')));
    const lineup=block('ssSix');
    for(const k of r.six)lineup.append(block('ssMate',avatar(k),b(who(k)),small(PLAYERS[k].pos)));
    row(title('先發名單','自由球員　'+who(club(team).libero)),lineup);
    recent();
    dock((paused?'接續比賽':s.final?'冠軍賽':'第 '+(s.day+1)+' 輪')+'　出賽',play);
  };
  const renderTable=()=>{
    row(title('例行賽排名',s.day+' / '+ROUNDS+' 輪'),tableCard(s.table,team),
      small('前兩名晉級。勝場相同依序比較得失分差、總得分和開季種子序。'));
    const pager=block('ssPager');
    const prev=button('','prev',()=>changeRound(-1),'‹'),next=button('','next',()=>changeRound(1),'›');
    prev.disabled=which===0;next.disabled=which===ROUNDS;
    const changeRound=step=>{which+=step;const scroll=content.scrollTop;draw();content.scrollTop=scroll;};
    pager.append(prev,b(which===ROUNDS?'冠軍賽':'第 '+(which+1)+' 輪　主隊在左'),next);
    row(pager);
    if(which===ROUNDS&&!s.final){row(small('例行賽結束後排定決賽對戰。'));return;}
    const games=which===ROUNDS?[d.cup||{a:s.pair[0],b:s.pair[1]}]:d.days[which]||
      PLAN[which].map(([a,b])=>({a,b}));
    row(block('ssCard ssPairings',...games.map(q=>gameLine(q,team))));
  };
  const renderLeaders=()=>{
    const menu=block('ssChoices');
    for(const [k,name] of prizes){
      const btn=button('','rank-'+k,()=>{category=k;draw();},name);
      btn.setAttribute('aria-pressed',category===k);menu.append(btn);
    }
    row(title('例行賽個人榜','第 '+d.year+' 季'),menu);
    const people=leaders(d,category);
    const ix=people.findIndex(q=>q.key==='me');
    const value=ix<0?0:people[ix].value;
    const number=1+people.filter(q=>q.value>value).length;
    row(block('ssCard ssMy',playerRow('me',ix<0?'暫無排名':'聯盟第 '+number+' 名',value)));
    if(category==='mvp')row(small('得分 × 3、助攻 × 2、到位接球 × 1.5、接球和攔網觸球各 × 0.5。'));
    if(category==='clean')row(small('依一傳及防守接球的到位次數排名。'));
    if(people.length){
      let rank=0,previous;
      const list=block('ssCard ssBoard');
      for(const [i,q] of people.entries()){
        if(q.value!==previous){previous=q.value;rank=i+1;}
        const line=playerRow(q.key,short(q.team)+'　'+q.row.games+' 場',q.value);
        line.prepend(num(rank));list.append(line);
      }
      row(list);
    }else row(block('ssBlank','本季尚無這項紀錄'));
  };


  const renderCareer=()=>{
    const all=s.archive;
    const titles=all.filter(r=>r.cup.winner===r.team).length;
    row(block('ssHero',small(who('me')+'　／　職業生涯'),block('ssNumbers',label('完整球季',all.length),
      label('冠軍',titles),label('個人獎項',all.reduce((n,c)=>n+c.medals.filter(q=>q.key==='me').length,0)))));
    if(!all.length){
      row(title('第一季的足跡'),block('ssCard ssNumbers',label('出賽',d.appear),label('先發',d.starts),label('薪資',d.earnings)),
        small('每季決賽結束後，這裡會保留球隊排名、冠軍、獎項和你的成績。'));
      recent();return;
    }
    const picker=el('select','ssSelect');picker.setAttribute('aria-label','挑選球季');
    for(const [i,y] of all.entries()){
      const option=el('option','','第 '+y.year+' 季　'+full(y.team));
      option.value=i;option.selected=i===archive;picker.append(option);
    }
    picker.onchange=()=>{archive=+picker.value;draw();};
    const y=all[archive],stats=y.stats;
    row(picker,title('我的球季',y.contract.term+'　收入 '+y.earnings),
      block('ssCard',block('ssNumbers',label('上場',y.appear),label('先發',y.starts),label('得分',stats.points||0)),
        block('ssNumbers',label('助攻',stats.assist||0),label('發球得分',stats.aces||0),label('攔網得分',stats.stuff||0))),
      title('冠軍賽',full(y.cup.winner)+'奪冠'),block('ssCard ssPairings',gameLine(y.cup,y.team)),tableCard(y.table,y.team),
      title('年度獎項'),hoops(y.medals));
    if(y.media?.length){
      row(title('賽後訪問'));
      for(const m of y.media)row(block('ssCard ssNews',small('第 '+m.day+' 場　對 '+short(m.team)),b(m.head),small(m.choice)));
    }
  };
  const sign=q=>{
    if(!s.finished||busy||d.interview)return;
    busy=true;
    try{
      if(!s.sign(q.team))throw Error('無效合約');
      location.reload();
    }catch(e){
      notice='無法儲存簽約結果，請檢查裝置空間後再試。';busy=false;draw();
    }
  };
  const contract=q=>block('ssCard ssContract',
    block('ssContractName',badge(q.team),block('ssFlex',b(full(q.team)),small(CLUBS[q.team][0])),
      b(q.term)),money(q),small('一年約　・　'+termText(q.promise)+'　・　輪替評分 '+(q.promise>=0?'+':'')+q.promise));
  const renderMarket=()=>{
    if(confirm){
      const q=confirm;
      row(title('確認簽約','第 '+(d.year+1)+' 季'),contract(q),
        block('ssCard ssNews',b(q.team===team?'留在'+full(team):'轉隊到'+full(q.team)),
        small(q.team===team?'下季延續球隊信任和目前陣容。':'轉隊後要和新教練重新建立信任。舊隊名單保留，街球搭檔會更換。'),
        small('簽約後會重新開啟遊戲。保留球員養成、外觀、衣櫥、主線和歷年紀錄，簽約金立即入帳。')),
        button('ssAlt','cancel-sign',()=>{confirm=null;draw();},'回到報價'));
      dock('簽一年約，開始第 '+(d.year+1)+' 季',()=>sign(q),'sign');return;
    }
    row(title('目前合約','第 '+d.year+' 季'),contract(d.contract),
      block('ssCard ssNumbers',label('出賽',d.appear),label('先發',d.starts),label('本季薪資',d.earnings)));
    if(!s.finished||d.interview){
      row(title('自由市場'),block('ssCard ssNews',b(d.interview?'完成賽後訪問再簽約':'冠軍賽後開放'),
        small('本季表現、球隊戰績、個人獎項和球迷支持會影響報價。選擇適合的輪替機會，或爭取更高的薪資。')));
      return;
    }
    row(title('自由市場',d.offers.length+' 份報價'));
    for(const q of d.offers){
      const card=contract(q);
      card.append(button('ssDetail','offer-'+q.team,()=>{confirm=q;notice=null;draw();},q.team===team?'查看續約條件　›':'洽談轉隊　›'));
      row(card);
    }
  };
  function draw(){
    content.replaceChildren();content.scrollTop=0;
    const menu={...tabs};
    if(d.interview)menu.home='訪問';
    else if(s.finished)menu.home='季末';
    nav.replaceChildren(...Object.entries(menu).map(([key,text])=>{
      const n=button('',key,()=>jump(key),text);
      n.setAttribute('aria-pressed',tab===key);return n;
    }));
    footer.replaceChildren();
    if(notice)row(block('ssNotice',notice));
    if(tab!=='home')dock('回到'+menu.home,()=>jump('home'),'return');
    ({home:renderHome,market:renderMarket,table:renderTable,league:renderLeaders,career:renderCareer})[tab]();
  }
  draw();
  if(!d.interview&&!s.finished&&typeof Worker!=='undefined')s.prepare().catch(()=>{});
}
