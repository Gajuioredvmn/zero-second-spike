// In-town career screens. The portrait is the live skinned figure in World.lens.
import { TEAMS, PLAYERS, HEARTS } from './config.js';
import { HOME, PARTNER, ROUTES, route } from './growth.js';
import { face } from './faces.js';
import { STOPS, CIRCUIT, JOB, DEALS, LEVELS, TASKS, ATTRS, SCOREKEYS } from './pro.js';
import { GOALS } from './street.js';
import { AREAS } from './town.js';
import { OFFICE } from './saga.js';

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
function changeFocus(t,k){t.pro.pick(k);t.io.snd.tap();}

export function reportCard(R,r){
  if(!r)return;
  const task=TASKS[r.job],extra=[];
  if(r.role)extra.push('升為'+LEVELS[r.role][1]);
  if(r.skill)extra.push(task.n+'提升');
  if(r.deal)extra.push(DEALS[r.deal].n+'履約');
  if(r.link)extra.push(PLAYERS[r.buddy].name+' 配合 '+r.link+' 次　默契 +6');
  if(r.buddy&&!r.link)extra.push('未與'+PLAYERS[r.buddy].name+'連續觸球');
  if(r.partner)extra.push(PLAYERS[r.partner].name+' 默契 +'+r.bond);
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
  const back=()=>{R.className='hide';R.replaceChildren();W.mode='walk';W.calm=1.8;W.cut=true;W.ui();t.banner();t.keep();};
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
  const goto=k=>{snd.tap();section=k;draw();};
  function draw(keep=false){
    const scroll=keep?page.scrollTop:0,lv=growth.at('me'),pt=growth.points('me'),{stats,overall}=p.ratings(growth);
    nav.replaceChildren(...Object.entries(categories).map(([key,name])=>{
      const a=navLink(key,name,key===section?'on':'');a.dataset.tab=key;a.setAttribute('aria-pressed',key===section);return a;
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
        add(row('能力值',pill(LEVELS[p.role][1]),sm('可用點數 '+pt)));
        const o=div('cpAttrs');
        for(const [k,n] of Object.entries(ATTRS)){
          const a=div('cpAttr',b(n),meter(stats[k]/100),num(stats[k]));
          if(k===p.task.attr&&p.skill())a.classList.add('trained');o.append(a);
        }
        add(o);
        const task=p.task;
        add(button('cpFocus',()=>goto('skill'),div('',sm('下場分工'),b(task.n)),div('',b(taskName(task)),sm('專長 '+starText(p.skill()))),b('›')));
        add(button('cpSchedule',()=>launch(t.io.makeover),div('',b('球員造型'),sm('五官、髮型和收藏')),b('捏臉 ›')));
        add(row('下一步'),button('cpSchedule',()=>{back();t.map();},div('',b(t.quest[0]),sm(t.quest[1])),b('地圖 ›')));
        if(d.active){const q=DEALS[d.active];add(button('cpSchedule',()=>goto('deal'),div('',b(q.n),sm(q.t)),b(d.deals[d.active].n+' / '+q.target)));}
        foot(navLink('train','成長　'+pt+' 點'),button('cpWhite',()=>launch(t.io.locker,'me'),'更衣室'));break;
      }
      case 'train':{
        add(row('花費點數',sm('剩餘 '+pt+' 點')));
        for(const [r,n] of Object.entries(ROUTES)){
          const i=growth.next('me',r),set=route('me',r),s=set[i];
          const c=div('cpItem',row(n,pill((i<0?set.length:i)+' / '+set.length)));
          if(s){
            const can=growth.can('me',r,i), f=button('cpDo',()=>{if(growth.learn('me',r,i)){snd.stamp?.(4);draw(true);}},s.cost+' 點　學習');
            f.disabled=!can;f.dataset.learn=r;c.append(div('cpBetween',div('',b(s.n+(s.v?' +'+Math.round(s.v*100):'')),sm(s.t)),f));
          }else c.append(sm('這條路線已學完'));
          add(c);
        }
        add(sm('到更衣室可查看整條路線，或退回已花的點數。'));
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
      case 'diary':{
        add(row('個人累計',sm('最長連勝 '+d.best+' 場')),statLine(d.totals,Object.keys(SCOREKEYS)));
        if(t.done)add(wide('衛冕戰勝場',d.defenses+' 場'));
        add(row('最近十場',sm('最新在上方')));
        if(!d.diary.length)add(div('cpItem',b('還沒上場'),sm('完成第一場比賽後，這裡會留下妳的表現。')));
        for(const r of d.diary){
          const q=TASKS[r.job];
          add(div('cpItem cpRecord',div('cpBetween',b((r.won?'勝　':'負　')+TEAMS[r.team].name),sm(r.defense?'衛冕戰':trial(r.court)),num(r.score.join(' : '))),
            div('cpPerformance',div('cpGrade',b(r.grade)),statLine(r.stats)),
            wide(q?.n||'表現',q?(r.met?'達成　':'')+q.label+' '+r.stats[r.job]+'/'+q.goal:''),
            sm('球迷 +'+r.fans+'　教練信任 +'+r.trust+(r.deal?'　'+DEALS[r.deal].n+'履約':''))));
        }
        foot(navLink('player','回到球員'),button('cpWhite',()=>launch(t.io.album),'圖鑑相簿'));break;
      }
      case 'more':{
        const mate=PARTNER.me, z=PLAYERS[mate];
        add(row(team.name,sm('經費 '+nfmt(growth.d.money)+' 萬')));
        if(z)add(div('cpItem',div('cpBetween',div('cpDuo',face(mate),div('',b('搭檔　'+z.name),sm('同場 '+(d.partnered[mate]||0)+' 次　默契 '+bond.lv(mate)+' / '+HEARTS.length))),
          button('cpDo',()=>W.cast.has('park-pair')?target('park-pair'):launch(t.io.locker,mate),W.cast.has('park-pair')?'去約練':'搭檔路線')),meter(bond.part(mate))));
        add(row('街頭三人組',sm('點選隊友調整同行陣容')));
        const friends=div('cpTrio');
        for(const k of t.S.trio){
          const a=button('cpPerson',()=>k==='me'?goto('player'):selectMate(k),face(k),div('',b(PLAYERS[k].name),sm(PLAYERS[k].pos+' '+Math.round(t.sta(k)*100)+'%')));
          a.dataset.who=k;friends.append(a);
        }
        add(friends);
        const q=div('cpTools');
        for(const [n,f] of [['排先發',()=>launch(t.io.six)],['更衣室',()=>launch(t.io.locker)],['圖鑑相簿',()=>launch(t.io.album)],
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
    page.replaceChildren(row('替換 '+PLAYERS[k].name,sm('選擇同行隊友')));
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


// Map coordinates share the road, park and court origins of Town.land.
// The roof has its own scene, so its city marker is at the elevator.
const districts=[
 ['hill','坡道',-65,-19,'#bc7059'],['work','公司',-31,-17,'#627897'],['hall','球館',10,-18,'#008eaa'],
 ['homes','住宅',43,22,'#aa774c'],['shops','商店街',-22,23,'#de573e'],['plaza','廣場',12,28,'#e87c2b'],
 ['park','公園',-60,24,'#308857'],['river','河堤',-9,71,'#008c86'],['beach','海灘',68,30,'#1e88ca']
];
const spots=['hill','roof','plaza','park','river','beach'];
function mapArt(t,select,focus){
  const W=t.io.world,P=W.hero.p,onRoof=P.x>150;
  const ns='http://www.w3.org/2000/svg', svg=document.createElementNS(ns,'svg');
  const add=(tag,o,n,parent=svg)=>{
    const a=document.createElementNS(ns,tag);for(const k in o)a.setAttribute(k,o[k]);
    if(n!=null)a.textContent=n;parent.append(a);return a;
  };
  const rect=(x,y,width,height,fill,rx=0)=>add('rect',{x,y,width,height,fill,rx});
  const road=(d,stroke,width)=>add('path',{d,fill:'none',stroke,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round'});
  svg.setAttribute('viewBox','-85 -44 174 138');svg.setAttribute('class','cpArt');
  rect(-85,-44,174,138,'#6dcfe5');rect(-85,-44,169,134,'#f4e7c6');
  rect(-85,-44,35,37,'#deb49c');rect(-50,-44,103,37,'#d7e6ee');
  rect(-85,5,49,45,'#88c990',2);rect(-36,5,27,45,'#ffc2a4',2);
  rect(-9,5,39,45,'#f8dca0');rect(-85,56,138,34,'#9ad6a0');
  rect(53,-44,30,134,'#ffdda0');rect(80,-44,2,134,'#fff6dd');
  for(const [x,z,w,h] of [[-42,-34,21,25],[-6,-36,33,27],[31,-35,19,25],[-35,7,7,40],[-17,7,7,40],[42,7,10,40],[21,63,18,10]]){
    rect(x,z+1.2,w,h,'#a0b4c6',1);rect(x,z,w,h,'#fafaff',1);rect(x+1,z+1,w-2,h-2,'#cad9e6',.8);
  }
  for(const [x,z,s] of [[-43,19,5],[-74,69,10],[-51,74,8],[11,82,4]])add('circle',{cx:x,cy:z,r:s,fill:x===-43?'#62cbe0':'#78bc83'});
  for(const [x,z] of [[-65,-21],[12,29],[-62,31],[-8,73],[67,31]]){
    rect(x-7.5,z-13.2,15,26.4,'#fff',.7);rect(x-6.9,z-12.6,13.8,25.2,'#4bb5bb',.5);
    rect(x-6.9,z-.5,13.8,1,'#fff');
  }
  road('M-50 0 V10 L-52 24 L-50 52 M-22 5 V60 L-19 66 M21 52 V63 L6 66','#fff4dc',3);
  const street='M-86 0H55 M36 0V52 M-86 53H55';
  road(street,'white',8);road(street,'#95a9be',5);
  add('path',{d:street,stroke:'#fbfdfd','stroke-width':.5,fill:'none','stroke-dasharray':'2 2'});
  for(const [id,name,x,y,c] of districts){
    const lock=spots.includes(id)&&id!=='plaza'&&!t.opened.includes(id);
    const a=add('g',{transform:`translate(${x} ${y})`,class:'cpDistrict',role:'button','aria-label':name,tabindex:0});
    const w=name.length*6+8;
    add('rect',{x:-w/2,y:-6,width:w,height:12,rx:2.7,fill:lock?'#66758b':c,stroke:'#fff','stroke-width':1},null,a);
    add('text',{y:2.2,'text-anchor':'middle',fill:'#fff'},name,a);
    if(lock)add('path',{d:'M-3 -9V-12Q0 -17 3 -12V-9M-4 -10H4V-5H-4Z',fill:'#657080',stroke:'#fff','stroke-width':1},null,a);
    a.onclick=()=>select(id);a.onkeydown=e=>{if(e.key==='Enter')select(id);};
  }
  const flag=(x,z,color)=>{
    const a=add('g',{transform:`translate(${x} ${z})`,'pointer-events':'none'});
    add('path',{d:'M0 0Q-1 -2 -4 -5A5 5 0 1 1 4 -5Z',fill:color,stroke:'#fff','stroke-width':1.3},null,a);
    add('circle',{cx:0,cy:-8,r:1.6,fill:'#fff'},null,a);
  };
  if(focus)flag(...(focus[0]>150?OFFICE:focus),'#ff533b');
  const [px,pz]=onRoof?OFFICE:[P.x,P.z];
  add('circle',{cx:px,cy:pz,r:3.6,fill:'#fff',stroke:'#163366','stroke-width':.65,'pointer-events':'none'});
  add('path',{transform:`translate(${px} ${pz}) rotate(${-W.turn*180/Math.PI})`,d:'M0 3L-2.35 -2.2L0 -1.1L2.35 -2.2Z',fill:'#1e4cbb','pointer-events':'none'});
  return svg;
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
  W.stopGuide();W.mode='note';W.ui();W.stick.x=W.stick.y=0;W.stick.id=W.look.id=null;W.knob();W.keys={};
  const close=()=>{B.className='hide';B.replaceChildren();W.mode='walk';W.calm=1;W.ui();};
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
    view.replaceChildren(q,mapArt(t,set,g?.at||area.at),div('cpLegend',sm('▲　妳的位置'),sm('●　目的地'),sm('點選地區')));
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
      const all=values.filter(a=>mode==='games'?a.kind==='foe'||a.role==='court'||a.id==='park-pair':a.kind==='talk'||a.kind==='item'||['bench','cart','sleep'].includes(a.role));
      for(const item of all)list.append(flag(item));
    }
    list.scrollTop=0;
  }
  draw();
}

