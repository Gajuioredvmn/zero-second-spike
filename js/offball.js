// Live, grounded play only. Two drawings per response. Each names the
// leading and balancing hand in shoulder space and the way weight arrives.
// The animator keeps the actual foot plant, velocity and contact targets.
const wrists = {
  hang:[.087,-.424,.075,-1.50,.06,'soft'],
  back:[.155,-.355,-.057,-1.38,.13,'soft'],
  cuff:[-.009,-.224,.205,-.26,.52,'soft'],
  low: [.052,-.307,.309,-.58,.84,'read'],
  knee:[.009,-.388,.188,-1.32,.26,'soft'],
  fan: [.239,-.266,.213,-.74,.55,'read'],
  wide:[.307,-.12,.228,-.18,.68,'read'],
  wing:[.337,-.028,.142,.13,.28,'read'],
  post:[.156,.046,.261,1.38,-.21,'read'],
  show:[.067,.119,.244,1.75,-.38,'read'],
  high:[.018,.039,.269,1.55,-.16,'read'],
  stop:[.048,-.084,.321,.94,-.26,'read'],
  fold:[-.02,-.12,.191,.52,.17,'soft'],
  cup: [-.041,-.097,.272,.93,.53,'cradle'],
  tray:[-.061,-.226,.351,.08,1.14,'cradle'],
  join:[-.093,-.249,.319,-.53,.90,'soft'],
  feel:[.141,-.188,.334,-.21,.87,'read'],
  line:[.207,-.067,.327,.07,.32,'read'],
  push:[.021,-.133,.398,.26,.71,'read'],
  tuck:[.044,-.290,.127,-1.15,.26,'soft'],
};
// sink (m), pitch, roll, opening of chest, weight over the lead leg (m), nod
const forms={
  tall:[-.036,-8, 0, 2, .01,-4],  bend:[.061, 9,-4, 5,.044, 2],
  still:[.005, 1, 1, 0,0,-2],     sink:[.084,10, 0, 1,.012,-2],
  load:[.044, 5,-7, 9,.065, 2],   free:[-.012,-3, 5,-9,-.04,1],
  split:[.051, 7,4,-8,-.048,-1],  wind:[.018, 3,3,14,-.03,-3],
  turn:[.002,-2,-4,16,.027, 2],   glide:[.026,5,-6,-7,.059,-2],
  check:[-.014,-4, 2,-13,.016,4], spring:[-.027,-5,-3,6,.035,-5]
};
// A draw is never a pose from the scoring album. The second drawing
// anticipates the next contact. Movement choice is fixed through a flight.
const plays = {
  send: ['跟進發球', [
    ['彎臂讓出球路','cuff hang check','tuck back turn'],
    ['回身張手站線','hang fold wind','wide low bend'],
    ['側身收肘','fan fan turn','fold cuff still'],
    ['向中路示意補防','stop tuck tall','line hang turn'],
    ['鬆肩轉入防守','hang back free','low feel split'],
    ['提手封短線','cuff knee load','post fold tall'],
    ['垂臂換重心','tuck fan glide','fan hang free'],
    ['抬肘示意補位','fold cuff turn','wing cuff still'],
    ['擺臂跟進','back feel wind','feel back load'],
    ['提示隊友讓出邊線','tuck low split','wide cuff turn'],
    ['出手後屈膝跟進','line back tall','low low bend'],
    ['收起指示手護後場','post knee wind','fold tray load'],
    ['雙臂後擺準備前壓','cup fold still','back back glide'],
    ['張臂確認間距','hang cuff bend','fan line check']
  ]],
  take: ['準備接發', [
    ['鬆腕再併臂','knee hang tall','join join sink'],
    ['先沉內側膝','cuff low load','low fan split'],
    ['側跨張開雙手','join cuff bend','fan wide glide'],
    ['鬆開雙肘','fold fold still','feel low bend'],
    ['抬掌確認界線','stop knee turn','fan knee load'],
    ['雙臂配合墊步','back back bend','tray tray split'],
    ['由窄轉寬守縫','tuck cuff free','line fan bend'],
    ['提肩試接','hang low still','tray join load'],
    ['單掌先探落點','feel hang wind','push low glide'],
    ['護住身前再分手','cup cup tall','fan low sink'],
    ['讓開外肩接追身球','feel feel bend','back tray turn'],
    ['側壓併腕守身旁','fan hang check','join tray glide'],
    ['先放遠手再迎球','fold back free','push feel load'],
    ['打開肘窩對準來球','knee knee split','tray feel bend']
  ]],
  seam: ['隊友接球', [
    ['收手讓球','feel low bend','cuff back free'],
    ['低手保護接球者','tuck fold turn','low tray sink'],
    ['讓肩避讓','low low load','back fold check'],
    ['攤掌補空位','hang tuck wind','wide feel glide'],
    ['拉開準備第二拍','join join split','line back turn'],
    ['側移兜短球','fan tuck free','tray low bend'],
    ['挺身找舉球員','knee knee sink','cup cuff spring'],
    ['把近側手讓開','stop low load','tuck fan turn'],
    ['回收防守平台','tray tray bend','fold fold tall'],
    ['撤開內臂留出通道','line tray bend','back wide check'],
    ['壓膝護前方空位','stop tuck turn','tray push sink'],
    ['先護中線再看傳球','join tray load','feel cup spring'],
    ['外手下沉準備接偏球','cuff fan still','wide tray split'],
    ['伸臂跟住隊友身後','back hang wind','low push glide']
  ]],
  recover: ['攻守轉換', [
    ['轉肩回看一傳','back cuff turn','low fan still'],
    ['先收再放外手','tuck fold split','wide tuck load'],
    ['伸手指示防區','fold hang tall','line knee turn'],
    ['退下交棒','post fold free','knee hang bend'],
    ['交替回擺','back fan check','fan back wind'],
    ['放低手肘','high stop spring','feel low glide'],
    ['回到腰側再打開','cuff cuff turn','fan fan sink'],
    ['轉回正面護中線','wing tuck wind','fold low still'],
    ['手腕回收預備','push tray load','cuff knee split'],
    ['轉髖收肘讓開落地區','feel wide still','tuck fold wind'],
    ['伸臂再撤回身側','push feel glide','cuff back check'],
    ['沉膝接替前方隊友','fold tuck tall','low wide bend'],
    ['後擺再提腕看來球','back knee load','cup stop spring'],
    ['反向引臂換邊守線','wide low turn','tuck line split']
  ]],
  offer: ['準備進攻', [
    ['單手要高球','fold hang turn','show fan spring'],
    ['讓出起跑線','line low check','back tuck wind'],
    ['提肘起步','hang cuff still','fold back load'],
    ['開肩向舉球員示意','cuff low wind','wing tuck tall'],
    ['沉身帶雙臂','stop low turn','back back bend'],
    ['側身亮掌','fan cuff split','post back turn'],
    ['擺臂牽制','back fold free','push hang spring'],
    ['手心向上要平球','knee cuff load','tray fan turn'],
    ['收肩再拉弓','fold fold check','back feel wind']
  ]],
  build: ['接應一傳', [
    ['托手準備補舉','low cuff bend','cup cup tall'],
    ['轉體留通道','feel fold turn','back hang check'],
    ['護住舉球員身後','fold tuck still','low tray load'],
    ['退半步掃視場地','stop hang spring','fan fan wind'],
    ['向前迎短傳','knee fan free','push tray bend'],
    ['伸手接應高傳','tuck cuff check','high cup spring'],
    ['回正再顧身側','join join bend','feel cuff turn'],
    ['引導攻手拉開','fold low turn','wing wide free'],
    ['護腰側準備移位','line tuck tall','cuff back load'],
    ['縮肘讓過快攻手','fan line check','tuck tuck turn'],
    ['反手外展留出傳球線','tray cuff split','back wide wind'],
    ['護住網邊偏傳','low back bend','cup stop tall'],
    ['兩腕靠近預備墊傳','cuff hang turn','join join glide'],
    ['拉低身體跟進救球','line knee still','low feel sink']
  ]],
  read: ['觀察對方舉球', [
    ['壓低肩膀看手型','hang cuff tall','feel knee load'],
    ['兩側探手讀線','low low split','line wide wind'],
    ['挺胸看過攔網','fan tuck bend','stop cuff tall'],
    ['守斜線先沉膝','cuff wide turn','tray low glide'],
    ['小撤手準備追球','feel feel still','tuck back free'],
    ['伸臂確認身側','knee hang bend','wing low turn'],
    ['頂肘再下壓','fold fold tall','low low sink'],
    ['單手領防','tuck fan free','line knee bend'],
    ['移重心顧吊球','low cuff load','tray tray split'],
    ['後拉外肘看快攻','low tray tall','feel back turn'],
    ['抬腕盯二次球','knee tuck bend','stop tray load'],
    ['側壓重心看舉球背面','fold feel still','fan knee glide'],
    ['放鬆手腕守長線','high fold check','hang fan split'],
    ['封住身前再跟邊攻','cup low bend','wide cuff wind']
  ]],
  shade: ['網前盯人', [
    ['單手找對位','cuff tuck turn','high fold tall'],
    ['外臂帶動併攔','wing stop free','post cup glide'],
    ['收肘讀快攻','post post tall','fold fold bend'],
    ['展掌顧兩側','cup cup still','post wide check'],
    ['沉肩準備橫移','stop fold turn','fan cuff split'],
    ['掌心朝網跟人','low low load','stop stop tall'],
    ['先提內手','high tuck spring','cup post wind'],
    ['側探再回中','line cuff load','fold high still'],
    ['擺肩預備封網','tuck back check','high high bend']
  ]],
  close: ['併攔準備', [
    ['收攏兩掌對球','post wide turn','high high bend'],
    ['抬外手封直線','stop cuff load','show cup spring'],
    ['肩帶肘跟上','fan back free','fold post glide'],
    ['先沉肘後立掌','cuff cuff sink','stop high tall'],
    ['預備小跳封口','high cup tall','fold stop load'],
    ['雙手上引','low fold glide','post show spring'],
    ['並肩時收窄','line post wind','cup fold still'],
    ['屈肘煞步','wide fan free','stop fold bend'],
    ['外掌掃至網前','wing cuff check','high stop turn']
  ]],
  cover: ['掩護攻手', [
    ['沉身護吊球','hang tuck free','low tray sink'],
    ['收臂讓出揮臂區','line low wind','fold cuff check'],
    ['止步接反彈','back fan turn','tray tray bend'],
    ['向網前探手','cuff knee still','feel push glide'],
    ['側身補攻手落點','fold back check','fan low split'],
    ['抬手防高反彈','tray cuff load','cup high spring'],
    ['兩手展開顧縫','join join still','wide fan bend'],
    ['低身形成平台','fan tuck turn','join tray sink'],
    ['一步回收顧後排','push fold load','knee low free'],
    ['收肩讓出助跑道','wide tray load','back tuck turn'],
    ['向下伸手護短彈','feel feel tall','push knee sink'],
    ['側轉雙掌保護中路','cup fold check','tray join turn'],
    ['抬腕跟攻手起跳','tuck hang split','high feel spring'],
    ['遠臂外展保護空檔','fan back wind','low line glide']
  ]],
  floor: ['後排防守', [
    ['兩腕下放守重扣','fold cuff turn','knee low sink'],
    ['向前推臂準備接','tuck tuck still','push tray bend'],
    ['側手拉開守斜線','low fan check','wide low load'],
    ['內外側換重心','feel knee glide','low line split'],
    ['短促收臂防打手','fan wide tall','fold cup still'],
    ['托腕頂正面','low knee bend','join join load'],
    ['低位張手防短球','back hang wind','fan feel sink'],
    ['壓住外側膝','cuff low split','tray knee glide'],
    ['雙手隨球抬高','knee fan bend','stop feel spring'],
    ['單臂前伸護吊球','fan knee split','push tuck glide'],
    ['收肩留出接球平台','stop fold tall','join tray sink'],
    ['從低位抬手守擦網','tray knee bend','cup post spring'],
    ['先沉外肩再守直線','cuff fan load','feel feel check'],
    ['兩肘退讓防追身','tray feel still','back cuff split']
  ]],
  save: ['保護反彈球', [
    ['張手墊起準備','hang hang sink','tray tray spring'],
    ['轉腰護短','fan back turn','join low bend'],
    ['抬肘護臉側','feel tuck split','post fold tall'],
    ['俯身摸短落點','fold cuff free','low push sink'],
    ['掌心上翻補第二球','tuck low still','tray cup load'],
    ['拉開身側接變線','join join load','fan wing turn'],
    ['撐開雙肘煞車','back low glide','wide feel split'],
    ['收手再找球','stop high tall','cuff low wind'],
    ['側身低位托球','wide knee check','tray join glide']
  ]]
};

// Each player has a preferred way of opening, falling into defence,
// asking for a pass and guarding a hitter, plus pickup delay (s), stride
// depth, arm span and finishing expression. Indexed into the rows above.
const style = {
  ace:      [5,1,4,8,.08,1.10,1.12,'bold'],
  setter:   [3,7,0,3,.04,.81,.90,'think'],
  quick:    [7,5,6,0,.02,1.14,1.03,'open'],
  lefty:    [1,2,5,7,.10,.94,1.11,'cool'],
  elegant:  [4,0,7,4,.12,.92,1.07,'calm'],
  tower:    [2,3,2,5,.09,1.05,.89,'focus'],
  libero:   [8,6,3,2,.01,1.21,1.13,'bold'],
  xia:      [0,2,3,4,.05,1.07,1.16,'open'],
  han:      [5,4,1,6,.13,.90,.87,'calm'],
  tang:     [6,7,0,1,.03,1.17,1.08,'grin'],
  i_goggle: [2,3,5,0,.06,.91,.96,'think'],
  i_cannon: [0,6,4,2,.05,1.14,1.10,'burn'],
  i_wall:   [5,1,2,3,.02,1.07,1.13,'glare'],
  i_violet: [6,8,1,5,.13,.97,.99,'calm'],
  i_wave:   [3,4,0,6,.04,1.15,1.12,'open'],
  i_giant:  [1,2,8,1,.11,.86,.92,'focus'],
  i_libero: [4,0,7,7,.03,1.16,.90,'focus'],
  b_shadow: [2,4,3,0,.09,.84,.93,'cool'],
  b_wave:   [6,8,5,4,.12,.90,1.14,'easy'],
  b_spark:  [7,5,8,5,.01,1.18,1.08,'grin'],
  b_violet: [3,2,1,2,.10,.93,.97,'proud'],
  b_cannon: [1,6,4,8,.06,1.13,1.11,'open'],
  b_wall:   [5,3,6,1,.04,1.08,1.15,'burn'],
  b_libero: [8,7,0,3,.02,1.15,.92,'think'],
  c_shadow: [0,4,1,0,.08,.86,.87,'calm'],
  c_queen:  [3,8,3,6,.11,.98,1.13,'proud'],
  c_giant:  [4,5,0,2,.12,.95,1.05,'easy'],
  c_goggle: [2,7,5,1,.06,.97,.94,'think'],
  c_violet: [1,1,4,7,.03,1.18,1.08,'glare'],
  c_spark:  [6,3,2,8,.07,1.06,.91,'cool'],
  c_libero: [8,0,7,4,.02,1.17,1.03,'focus']
};
function drawing(text) {
  const [a,b,c]=text.split(' ');
  return [wrists[a],wrists[b],forms[c]];
}
const table={};
for (const [key,[stage,rows]] of Object.entries(plays)) {
  table[key]=rows.map(([name,a,b])=>({name,stage,first:drawing(a),last:drawing(b)}));
}

const smooth=t=>t<0?0:t>1?1:t*t*(3-2*t);
const mix=(a,b,w)=>a+(b-a)*w;
function situation(m,p) {
  // Use the real direction of an actual ball in play, never the computer's
  // concealed target, blocking judgement or next attack choice.
  if(m.dig) {
    if(m.dig.def!==p.team) return 'recover';
    if(m.dig.touched) return 'save';
    return 'seam';
  }
  if(m.state==='toss') return p.team===m.serving ? 'send' : 'take';
  if(m.state==='pass') {
    if(m.setPlan?.i===p.team) return p.act.k==='hit' ? 'offer' : 'build';
    return p.act.k==='blkReady' || p.act.k==='blk' ? 'shade' : 'read';
  }
  if(m.hit?.p.team===p.team || m.setPlan?.i===p.team) return 'cover';
  return p.act.k==='blk' || p.act.k==='blkReady' ? 'close' : 'floor';
}
const family={send:0,take:1,seam:1,recover:0,offer:2,build:2,read:1,shade:3,close:3,cover:3,floor:1,save:1};
// Reserve a drawing for the duration of the play, including the time
// between a player's first step and her partner noticing the same cue.
// Teammates may have sat out very different numbers of rotations.
const squads=new WeakMap();
function select(m,p,key,book,source) {
  let squad=squads.get(m);
  if(!squad)squads.set(m,squad=new Map());
  const visit=book.count[key]||0, n=table[key].length;
  const slot=p.slotNow || p.slot || p.d.no;
  const lane=(p.role==='L'?1:p.role==='S'?2:slot)%3;
  const preference=style[p.key][family[key]];
  const start=(preference+visit*[2,4,5][lane])%n;
  const recent=book.last[key]??=[];
  let best=-Infinity, index=start;
  for(let i=0;i<n;i++) {
    const option=(start+i)%n, age=recent.indexOf(option);
    let score=(age===-1 ? n : age)-i*.02;
    for(const [mate,choice] of squad){
      if(mate!==p && mate.team===p.team && mate.on && choice.source===source &&
        choice.key===key && choice.index===option && choice.rally===m.rally) {
        score-=2*n;
        break;
      }
    }
    if(score>best) {best=score;index=option;}
  }
  squad.set(p,{source,key,index,rally:m.rally});
  return index;
}

export function offBall(rig,S,dt) {
  const {p,m}=rig, a=p.act, k=a.k, pref=style[p.key];
  if(!pref || !m || !p.on || m.hold || m.over || m.opt?.drill ||
     !['toss','pass','set'].includes(m.state) || p.air || p.down>m.t || m.t-p.landT<.28 ||
     (k!=='idle' && k!=='ready' && k!=='blkReady' &&
      !(k==='hit' && !a.run && !a.done && a.start>m.t) && !(k==='blk' && a.wait)) ||
     S.solo || S.cp || S.exchange || S.ik || S.warp || S.hold || S.nofoot || S.kick ||
     m.dig?.b?.p===p || rig.wince || rig.land || rig.airA || rig.calls && k==='hit') {
    rig.coverBeat=null;
    return;
  }
  const key=situation(m,p), source=m.dig || (m.state==='pass'?m.setPlan:m.hit);
  let beat=rig.coverBeat;
  if(!beat || beat.source!==source || beat.key!==key || beat.rally!==m.rally) {
    const book=rig.coverBook??={count:{},last:{}};
    const index=select(m,p,key,book,source);
    const dx=m.ball.x-p.x;
    const across=Math.abs(dx)>.45 ? dx : Math.abs(p.x)>.3 ? -p.x : (p.d.lefty?-1:1)*Math.cos(p.yaw);
    const side=across*Math.cos(p.yaw)<0 ? -1 : 1;
    const flight=key==='send'||key==='take'?m.hit?.tc:key==='read'||key==='build'||key==='shade'||key==='offer'?m.setPlan?.ts:m.hit?.th;
    const stop=key==='offer' ? Math.min(a.start,flight) : m.dig ? m.dig.tl : flight;
    const duration=Number.isFinite(stop) ? Math.max(.25,Math.min(1.22,stop-m.t)) : .70;
    const delay=pref[4]*Math.min(1,duration/.72);
    beat=rig.coverBeat={key,source,rally:m.rally,side,index,start:m.t+delay,duration,book};
  }
  const {first,last,name,stage}=table[key][beat.index];
  const t=m.t-beat.start, side=beat.side, speed=Math.hypot(p.vx,p.vz);
  const u=t/beat.duration;
  const weight=smooth(t/Math.min(.19,beat.duration*.34))*(1-.78*smooth((u-.90)/.47));
  if(weight<=.002)return;
  if(!beat.counted && weight>.38){
    beat.counted=true;
    const recent=beat.book.last[key], before=recent.indexOf(beat.index);
    if(before>=0)recent.splice(before,1);
    recent.unshift(beat.index);
    beat.book.count[key]=(beat.book.count[key]||0)+1;
  }
  // Same body clock, different timings. Lower body loads first. The
  // other arm follows the near arm. Foot locks and running cadence stay.
  const turn=smooth((u-.18)/.52), settle=Math.sin(Math.PI*Math.min(1,u));
  const moving=smooth((speed-.58)/3.2);
  const w=weight*(1-.48*moving);
  const body=i=>mix(first[2][i],last[2][i],turn)*w;
  S.drop=(S.drop||0)+body(0)*pref[5]*(1-.56*moving);
  S.cp={pitch:body(1)*pref[5],roll:side*body(2),tw:side*body(3),
    bank:side*body(2)*.36,shift:side*body(4)*(1-.78*moving),nod:body(5),
    turn:-side*body(3)*.48,tilt:-side*body(2)*.42};
  if (S.stand && S.spread) {
    S.spread[0]+=.024*settle*w*pref[5];
    S.spread[1]+=side*.037*w;
  }
  const close=key==='shade'||key==='close';
  S.offBall={name,stage,w:weight,first,last,side,
    near:smooth((u-.21)/.49),far:smooth((u-.33)/.51),
    span:pref[6],balance:1-moving*(close?.22:.72),close};
  if (weight>.6 && u<.79 && (key==='save'||key==='offer'||key==='close')) S.reaction=pref[7];
}
