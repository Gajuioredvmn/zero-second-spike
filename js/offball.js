import { kin } from './config.js';
// One ID describes one continuous volleyball action. Each row directs
// both arms, the trunk, a footwork score, the path through the strongest
// drawing and the balanced exit. No score/intro/album animation here.
import { score, poseAt, ease } from './courtSteps.js';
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
const plays = {
  send: ['跟進發球', [
    ['斜退收臂讓出發球線','cuff hang check','tuck back turn','slip','tucked','wide knee free'],
    ['回身張手站線','hang fold wind','wide low bend','anchor','pass','feel low bend'],
    ['側身收肘','fan fan turn','fold cuff still','pull','side','hang cuff split'],
    ['向中路示意補防','stop tuck tall','line hang turn','point','call','stop low bend'],
    ['鬆肩轉入防守','hang back free','low feel split','drop','spread','tray low sink'],
    ['提手封短線','cuff knee load','post fold tall','raise','wall','stop cuff load'],
    ['垂臂換重心','tuck fan glide','fan hang free','rock','check','knee fan split'],
    ['抬肘示意補位','fold cuff turn','wing cuff still','guide','tall','line tuck turn'],
    ['擺臂跟進','back feel wind','feel back load','step','lean','tray hang glide'],
    ['提示隊友讓出邊線','tuck low split','wide cuff turn','yield','side','fan tuck free'],
    ['出手後屈膝跟進','line back tall','low low bend','brake','dip','fan tray load'],
    ['收起指示手護後場','post knee wind','fold tray load','pivot','read','low feel sink'],
    ['雙臂後擺準備前壓','cup fold still','back back glide','pounce','drive','tray tuck bend'],
    ['張臂確認間距','hang cuff bend','fan line check','split','spread','feel low split'],
    ['踮步探看對方一傳','low feel sink','cup fold tall','raise','read','fan cuff check'],
    ['半轉身前壓短線','back fan check','push cuff glide','pivot','lean','tray low bend'],
    ['沉髖撥手換防','low wide split','fold back load','switch','dip','cuff feel still'],
    ['跨出一步收住斜線','fold tuck wind','line tray load','stretch','side','feel low split'],
    ['後撤半步讓過發球線','wide hang bend','tuck knee free','retreat','tucked','hang fan turn'],
    ['雙肘內收追前點','fan tray still','fold fold glide','creep','drive','tray cuff load'],
    ['抬掌確認前後排','back fold split','show stop turn','guide','call','stop fan tall'],
    ['拉開外腳看界線','tray tuck free','low wing turn','yield','spread','hang line split'],
    ['前掌點地守回頭球','cup low tall','join tray sink','brace','low','feel knee bend'],
    ['錯步後撤護接應','line cup wind','back fan check','cross','read','tuck low free']
  ]],
  take: ['準備接發', [
    ['穩住前腳鬆腕併臂','knee hang tall','join join sink','brace','pass','tray low bend'],
    ['先沉內側膝','cuff low load','low fan split','rock','dip','feel knee load'],
    ['側跨張開雙手','join cuff bend','fan wide glide','stretch','reach','low line split'],
    ['鬆開雙肘','fold fold still','feel low bend','bounce','low','tray feel bend'],
    ['抬掌確認界線','stop knee turn','fan knee load','check','tall','low cuff turn'],
    ['雙臂配合墊步','back back bend','tray tray split','hop','pass','feel tray sink'],
    ['由窄轉寬守縫','tuck cuff free','line fan bend','split','spread','wide knee load'],
    ['提肩試接','hang low still','tray join load','press','dip','tray low sink'],
    ['單掌先探落點','feel hang wind','push low glide','creep','reach','feel knee bend'],
    ['護住身前再分手','cup cup tall','fan low sink','anchor','low','tray fan sink'],
    ['讓開外肩接追身球','feel feel bend','back tray turn','slip','side','tuck feel split'],
    ['側壓併腕守身旁','fan hang check','join tray glide','lunge','pass','join tray bend'],
    ['先放遠手再迎球','fold back free','push feel load','step','low','low push glide'],
    ['打開肘窩對準來球','knee knee split','tray feel bend','pivot','reach','tray feel load'],
    ['先放肩再往前跟','high tuck check','tray fan bend','step','lean','push low glide'],
    ['沉髖撤腳防長球','fan feel load','knee tuck free','retreat','dip','tray cuff split'],
    ['窄步讓出中路','wide low still','cuff back turn','yield','tucked','hang feel free'],
    ['半轉身追側旋','fold fan split','low push wind','turn','side','fan tray glide'],
    ['後腳跟進托短球','hang wing check','tray join bend','scoop','pass','low tray sink'],
    ['雙掌抬起防高飄','tray feel sink','cup high tall','raise','wall','cup stop spring'],
    ['停步放低前臂','line fold tall','knee knee bend','brake','low','low join sink'],
    ['錯步拉開防擦網','stop fan turn','wide tray split','cross','spread','fan push glide'],
    ['沉外肩避讓同伴','low feel sink','tuck line check','slip','side','hang low free'],
    ['小跳落穩看球','fold cuff tall','low tray load','hop','dip','tray feel bend']
  ]],
  seam: ['隊友接球', [
    ['撤步收手讓球','feel low bend','cuff back free','pull','tucked','hang cuff check'],
    ['低手保護接球者','tuck fold turn','low tray sink','creep','low','tray knee bend'],
    ['讓肩避讓','low low load','back fold check','yield','side','tuck knee free'],
    ['攤掌補空位','hang tuck wind','wide feel glide','guide','reach','feel low turn'],
    ['拉開準備第二拍','join join split','line back turn','anchor','spread','low feel split'],
    ['側移兜短球','fan tuck free','tray low bend','scoop','pass','tray low sink'],
    ['挺身找舉球員','knee knee sink','cup cuff spring','raise','tall','high fold turn'],
    ['把近側手讓開','stop low load','tuck fan turn','slip','tucked','hang fan split'],
    ['回收防守平台','tray tray bend','fold fold tall','bounce','check','cuff feel tall'],
    ['撤開內臂留出通道','line tray bend','back wide check','pivot','side','fan low check'],
    ['壓膝護前方空位','stop tuck turn','tray push sink','pounce','dip','low tray sink'],
    ['先護中線再看傳球','join tray load','feel cup spring','rock','read','cup feel turn'],
    ['外手下沉準備接偏球','cuff fan still','wide tray split','stretch','low','wide tray bend'],
    ['伸臂跟住隊友身後','back hang wind','low push glide','step','lean','push low load'],
    ['腳尖回扣護反彈','post fold tall','join feel bend','pivot','pass','tray low load'],
    ['跟到傳球者後側','back hang still','feel tuck glide','cross','lean','tray fan bend'],
    ['掌心外翻讓主接手','low low bend','stop wing check','yield','call','cuff wide free'],
    ['碎步留後點','tray knee load','hang fold free','retreat','read','low feel split'],
    ['轉體看身後落點','cup wide split','back low wind','turn','side','cuff fan turn'],
    ['提肘避開接球線','hang feel bend','post post tall','pull','wall','fold cup spring'],
    ['先止步再攤臂','push tuck free','tray wide sink','brake','spread','low fan load'],
    ['從側邊低位跟進','fan back check','low join glide','lunge','dip','tray feel bend'],
    ['斜後墊步撿漏球','high cup turn','low cuff split','hop','low','knee tray sink'],
    ['點手提示補傳','hang knee load','line post tall','point','call','fold high turn']
  ]],
  recover: ['攻守轉換', [
    ['轉肩回看一傳','back cuff turn','low fan still','turn','side','feel low check'],
    ['先收再放外手','tuck fold split','wide tuck load','slip','spread','fan hang split'],
    ['探步指出防區','fold hang tall','line knee turn','point','call','wide cuff turn'],
    ['退下交棒','post fold free','knee hang bend','pull','read','low cuff free'],
    ['交替回擺','back fan check','fan back wind','switch','drive','hang feel wind'],
    ['放低手肘','high stop spring','feel low glide','brake','low','knee feel sink'],
    ['回到腰側再打開','cuff cuff turn','fan fan sink','anchor','spread','line low bend'],
    ['轉回正面護中線','wing tuck wind','fold low still','pivot','read','tray cuff tall'],
    ['手腕回收預備','push tray load','cuff knee split','bounce','check','fold tuck free'],
    ['轉髖收肘讓開落地區','feel wide still','tuck fold wind','yield','side','cuff fan turn'],
    ['伸臂再撤回身側','push feel glide','cuff back check','rock','reach','fan low load'],
    ['沉膝接替前方隊友','fold tuck tall','low wide bend','pounce','dip','feel knee bend'],
    ['後擺再提腕看來球','back knee load','cup stop spring','step','tall','cup feel spring'],
    ['反向引臂換邊守線','wide low turn','tuck line split','cross','drive','low line split'],
    ['轉身讓隊友切入','low fan wind','tuck line free','slip','side','hang wide check'],
    ['立掌提示守短線','back tray bend','stop hang turn','guide','wall','fold cuff tall'],
    ['沉腰守第二落點','wing low still','join tray sink','scoop','pass','low feel load'],
    ['前跨推掌接吊球','cup fold free','push fan glide','creep','reach','tray line bend'],
    ['撤腿打開反擊空間','tray cuff load','back wing check','retreat','spread','tuck wide split'],
    ['落肩掃過身前','stop feel turn','knee join sink','brake','dip','fan low bend'],
    ['墊腳迎對方長傳','fan back free','cup tray tall','hop','read','feel fold spring'],
    ['收腳換攻擊側','feel wing split','fold back load','switch','side','fan hang turn'],
    ['跨步張臂護空檔','low low sink','line wide glide','stretch','reach','feel fan wind'],
    ['屈膝封住小球','fold high check','tray push bend','lunge','low','low tray sink']
  ]],
  offer: ['準備進攻', [
    ['單手要高球','fold hang turn','show fan spring','raise','call','high fan tall'],
    ['讓出起跑線','line low check','back tuck wind','yield','side','tuck back free'],
    ['提肘起步','hang cuff still','fold back load','step','drive','fold hang load'],
    ['開肩向舉球員示意','cuff low wind','wing tuck tall','guide','tall','line cuff turn'],
    ['沉身帶雙臂','stop low turn','back back bend','pounce','drive','fan back glide'],
    ['側身亮掌','fan cuff split','post back turn','pivot','call','post fold spring'],
    ['擺臂牽制','back fold free','push hang spring','switch','reach','feel back turn'],
    ['手心向上要平球','knee cuff load','tray fan turn','creep','lean','tray tuck wind'],
    ['收肩再拉弓','fold fold check','back feel wind','pull','side','fold back check']
  ]],
  build: ['接應一傳', [
    ['托手準備補舉','low cuff bend','cup cup tall','raise','tall','cup fold spring'],
    ['轉體留通道','feel fold turn','back hang check','slip','side','tuck fan check'],
    ['護住舉球員身後','fold tuck still','low tray load','creep','low','tray low sink'],
    ['退半步掃視場地','stop hang spring','fan fan wind','retreat','read','low fan free'],
    ['向前迎短傳','knee fan free','push tray bend','pounce','reach','tray feel bend'],
    ['伸手接應高傳','tuck cuff check','high cup spring','guide','call','high fold turn'],
    ['回正再顧身側','join join bend','feel cuff turn','rock','spread','feel tray split'],
    ['引導攻手拉開','fold low turn','wing wide free','point','tall','wing fan turn'],
    ['護腰側準備移位','line tuck tall','cuff back load','pivot','side','cuff low load'],
    ['縮肘讓過快攻手','fan line check','tuck tuck turn','pull','tucked','fold back check'],
    ['反手外展留出傳球線','tray cuff split','back wide wind','yield','spread','back wide free'],
    ['護住網邊偏傳','low back bend','cup stop tall','step','wall','cup stop tall'],
    ['兩腕靠近預備墊傳','cuff hang turn','join join glide','brace','pass','join low sink'],
    ['拉低身體跟進救球','line knee still','low feel sink','scoop','lean','tray fan glide']
  ]],
  read: ['觀察對方舉球', [
    ['壓低肩膀看手型','hang cuff tall','feel knee load','brake','lean','feel cuff bend'],
    ['兩側探手讀線','low low split','line wide wind','stretch','spread','fan wide split'],
    ['挺胸看過攔網','fan tuck bend','stop cuff tall','raise','tall','fold feel check'],
    ['守斜線先沉膝','cuff wide turn','tray low glide','lunge','dip','low fan load'],
    ['小撤手準備追球','feel feel still','tuck back free','retreat','tucked','hang tuck free'],
    ['伸臂確認身側','knee hang bend','wing low turn','point','reach','line low turn'],
    ['頂肘再下壓','fold fold tall','low low sink','brace','low','tray tray bend'],
    ['單手領防','tuck fan free','line knee bend','guide','call','feel knee load'],
    ['移重心顧吊球','low cuff load','tray tray split','creep','pass','tray low glide'],
    ['後拉外肘看快攻','low tray tall','feel back turn','turn','side','low back wind'],
    ['抬腕盯二次球','knee tuck bend','stop tray load','bounce','wall','stop cup spring'],
    ['側壓重心看舉球背面','fold feel still','fan knee glide','rock','read','fan knee split'],
    ['放鬆手腕守長線','high fold check','hang fan split','pull','check','hang low free'],
    ['封住身前再跟邊攻','cup low bend','wide cuff wind','pivot','spread','line cuff turn'],
    ['內腳煞停防背舉','line fan wind','back low check','pull','side','tuck feel free'],
    ['收窄步幅守快球','fan wing tall','fold tray bend','brake','tucked','low join sink'],
    ['小墊步守打手','cup tuck load','low wide split','hop','spread','feel low bend'],
    ['側轉準備追邊線','hang low still','push back turn','turn','reach','fan knee wind'],
    ['跨出半步伸臂護短','stop fold free','push join glide','pounce','pass','tray low sink'],
    ['沉肩單手壓低','wide tray tall','knee fan load','lunge','dip','low feel glide'],
    ['側讓再看攻手','tray high turn','tuck wide free','yield','read','hang line check'],
    ['跟到對面攻手外肩','back feel check','post fan glide','cross','wall','stop cuff turn'],
    ['收胯預留後退步','line cuff bend','hang knee split','retreat','low','fold tray free'],
    ['移步換防直線','fan low load','cup stop wind','switch','call','low line split']
  ]],
  shade: ['網前盯人', [
    ['單手找對位','cuff tuck turn','high fold tall','raise','wall','high cup tall'],
    ['外臂帶動併攔','wing stop free','post cup glide','cross','spread','post stop glide'],
    ['收肘讀快攻','post post tall','fold fold bend','brake','dip','fold cup load'],
    ['展掌顧兩側','cup cup still','post wide check','stretch','wall','high line turn'],
    ['沉肩準備橫移','stop fold turn','fan cuff split','pull','low','feel fold split'],
    ['掌心朝網跟人','low low load','stop stop tall','hop','wall','stop cup spring'],
    ['先提內手','high tuck spring','cup post wind','point','tall','post high wind'],
    ['側探再回中','line cuff load','fold high still','rock','side','fold high turn'],
    ['擺肩預備封網','tuck back check','high high bend','switch','drive','stop high bend'],
    ['立掌示意留出直線','fold hang still','post line turn','guide','call','stop fan tall'],
    ['跟一步雙手上提','cup tuck free','high show load','step','wall','stop cup spring'],
    ['墊步收肘盯快攻','wing stop turn','fold fold sink','hop','tucked','cup high bend'],
    ['讓肩留出併攔線','post cup bend','tuck wide check','yield','side','fold stop split'],
    ['轉掌追蹤背舉','tray fold load','line high wind','pivot','read','post stop turn']
  ]],
  close: ['併攔準備', [
    ['收攏兩掌對球','post wide turn','high high bend','cross','wall','high cup load'],
    ['墊高外掌封直線','stop cuff load','show cup spring','raise','tall','show stop spring'],
    ['肩帶肘跟上','fan back free','fold post glide','step','side','fold high turn'],
    ['先沉肘後立掌','cuff cuff sink','stop high tall','brake','wall','stop post bend'],
    ['預備小跳封口','high cup tall','fold stop load','hop','dip','cup fold sink'],
    ['雙手上引','low fold glide','post show spring','pounce','wall','high post spring'],
    ['並肩時收窄','line post wind','cup fold still','pull','tucked','cup cup tall'],
    ['屈肘煞步','wide fan free','stop fold bend','anchor','lean','stop fold load'],
    ['外掌掃至網前','wing cuff check','high stop turn','stretch','spread','high stop turn']
  ]],
  cover: ['掩護攻手', [
    ['沉身護吊球','hang tuck free','low tray sink','creep','low','low tray bend'],
    ['收臂讓出揮臂區','line low wind','fold cuff check','yield','tucked','cuff back free'],
    ['止步接反彈','back fan turn','tray tray bend','brake','pass','tray feel sink'],
    ['向網前探手','cuff knee still','feel push glide','pounce','reach','feel push glide'],
    ['側身補攻手落點','fold back check','fan low split','slip','side','fan low load'],
    ['抬手防高反彈','tray cuff load','cup high spring','raise','wall','cup stop tall'],
    ['兩手展開顧縫','join join still','wide fan bend','stretch','spread','wide feel split'],
    ['低身形成平台','fan tuck turn','join tray sink','scoop','pass','join low sink'],
    ['一步回收顧後排','push fold load','knee low free','retreat','read','tuck knee free'],
    ['收肩讓出助跑道','wide tray load','back tuck turn','pull','side','back hang check'],
    ['向下伸手護短彈','feel feel tall','push knee sink','lunge','dip','feel knee bend'],
    ['側轉雙掌保護中路','cup fold check','tray join turn','pivot','pass','tray join load'],
    ['抬腕跟攻手起跳','tuck hang split','high feel spring','bounce','tall','high cuff spring'],
    ['遠臂外展保護空檔','fan back wind','low line glide','guide','reach','fan wide turn']
  ]],
  floor: ['後排防守', [
    ['兩腕下放守重扣','fold cuff turn','knee low sink','brace','dip','low knee sink'],
    ['向前推臂準備接','tuck tuck still','push tray bend','pounce','reach','push low glide'],
    ['側手拉開守斜線','low fan check','wide low load','stretch','side','line fan load'],
    ['內外側換重心','feel knee glide','low line split','rock','spread','low feel split'],
    ['短促收臂防打手','fan wide tall','fold cup still','brake','tucked','cuff tray bend'],
    ['托腕頂正面','low knee bend','join join load','anchor','pass','tray join sink'],
    ['低位張手防短球','back hang wind','fan feel sink','split','low','fan tray bend'],
    ['壓住外側膝','cuff low split','tray knee glide','lunge','lean','tray knee load'],
    ['雙手隨球抬高','knee fan bend','stop feel spring','raise','wall','stop cup spring'],
    ['單臂前伸護吊球','fan knee split','push tuck glide','creep','reach','feel tuck glide'],
    ['收肩留出接球平台','stop fold tall','join tray sink','pull','pass','join low split'],
    ['從低位抬手守擦網','tray knee bend','cup post spring','bounce','tall','cup stop tall'],
    ['先沉外肩再守直線','cuff fan load','feel feel check','pivot','side','low feel turn'],
    ['兩肘退讓防追身','tray feel still','back cuff split','retreat','check','tuck hang free'],
    ['墊步回撤防平飛','fold wide tall','low back free','retreat','tucked','fan low split'],
    ['轉身護邊線','hang feel split','push low turn','turn','side','line cuff wind'],
    ['錯步盯住手腕','cup cup spring','fan tuck load','cross','read','low feel bend'],
    ['前腳觸地補短線','tray back free','join feel glide','step','pass','tray push sink'],
    ['抬肩收腕守高球','low fan bend','high stop tall','raise','wall','cup fold check']
  ]],
  save: ['保護反彈球', [
    ['張手墊起準備','hang hang sink','tray tray spring','bounce','pass','tray feel bend'],
    ['轉腰護短','fan back turn','join low bend','pivot','low','tray low glide'],
    ['抬肘護臉側','feel tuck split','post fold tall','slip','wall','post cup turn'],
    ['俯身摸短落點','fold cuff free','low push sink','scoop','reach','feel knee sink'],
    ['掌心上翻補第二球','tuck low still','tray cup load','raise','tall','cup high spring'],
    ['拉開身側接變線','join join load','fan wing turn','rock','spread','low wide split'],
    ['撐開雙肘煞車','back low glide','wide feel split','brake','side','wide fold load'],
    ['收手再找球','stop high tall','cuff low wind','pull','tucked','cuff low free'],
    ['側身低位托球','wide knee check','tray join glide','lunge','pass','tray tray bend']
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
  c_libero: [8,0,7,4,.02,1.17,1.03,'focus'],
  t_chart:  [4,5,2,0,0.05,0.86,0.91,'think'],
  t_wake:   [6,3,1,4,0.05,1.12,1.06,'bold'],
  t_reef:   [3,1,6,2,0.09,1.05,0.97,'calm'],
  t_sail:   [0,2,5,7,0.07,0.94,1.11,'cool'],
  t_rill:   [2,6,3,8,0.04,1.01,0.94,'easy'],
  t_bank:   [8,1,5,6,0.03,1.15,0.98,'grin'],
  t_pearl:  [4,0,6,2,0.02,1.23,1.04,'open'],
  r_tempo:  [3,6,5,1,0.09,0.83,0.89,'think'],
  r_brass:  [2,3,4,6,0.06,1.14,1.09,'grit'],
  r_sync:   [6,2,5,7,0.02,1.21,1.02,'smirk'],
  r_echo:   [4,6,1,0,0.1,0.98,1.07,'warm'],
  r_swing:  [7,4,3,2,0.06,1.1,1.14,'smile'],
  r_bass:   [1,2,6,8,0.11,0.92,0.91,'calm'],
  r_click:  [5,1,2,6,0.02,1.25,1.02,'bold'],
  p_stem:   [3,6,0,5,0.1,0.86,1.02,'think'],
  p_ridge:  [1,3,7,2,0.04,1.09,1.15,'burn'],
  p_ash:    [0,1,4,7,0.13,0.9,1.12,'easy'],
  p_peak:   [5,6,8,1,0.08,1.08,1.16,'bold'],
  p_leaf:   [2,5,6,3,0.05,1.12,0.99,'warm'],
  p_grove:  [0,4,6,2,0.07,1.02,1.09,'focus'],
  p_moss:   [6,0,7,4,0.04,1.19,0.91,'focus'],
  f_lens:   [0,4,1,6,0.08,0.87,0.9,'think'],
  f_dawn:   [2,3,7,5,0.06,1.01,1.1,'focus'],
  f_arc:    [4,1,0,3,0.02,1.18,1.03,'grin'],
  f_glint:  [5,4,6,8,0.1,1.03,1.14,'cool'],
  f_prism:  [2,7,4,1,0.06,1.05,1.09,'easy'],
  f_halo:   [8,2,6,0,0.12,0.95,1.11,'calm'],
  f_lux:    [7,0,5,2,0.02,1.28,0.97,'open'],
};
function drawing(text) {
  const [a,b,c]=text.split(' ');
  return [wrists[a],wrists[b],forms[c]];
}
export const playsBySituation={};
for (const [key,[stage,rows]] of Object.entries(plays)) {
  playsBySituation[key]=rows.map(([name,a,b,step,arc,c],index)=>({
    id:key+'-'+(index+1),name,stage,...score(drawing(a),drawing(b),step,arc,drawing(c))
  }));
}

function situation(m,p) {
  // Use the real direction of an actual ball in play, never the computer's
  // concealed target, blocking judgement or next attack choice.
  if(m.dig) {
    if(m.dig.def!==p.team) return 'recover';
    if(m.dig.touched) return 'save';
    return 'seam';
  }
  if(m.setPlan?.save?.cover===p && p.act.protect)return 'save';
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
  const options=playsBySituation[key], n=options.length;
  const slot=p.slotNow || p.slot || p.d.no;
  const pref=style[p.key][family[key]], count=book.count[key]||0;
  // Avoid playing the same short list at the start of every match.
  // Never consume the simulation, sound or camera random streams.
  const seed=m.opt?.seed??0;
  const first=(Math.imul(seed^slot,0x45d9f3b)>>>0)%n;
  const start=(first+pref+count*[5,7,11][slot%3])%n;
  const recent=book.last[key]??=[];
  let best=-Infinity, index=start;
  const front=p.z*p.s<3, reaching=Math.abs(m.ball.x-p.x)>2;
  for(let i=0;i<n;i++) {
    const option=(start+i)%n, age=recent.indexOf(option), move=options[option];
    let score=(age===-1 ? n+3 : age)-i*.055;
    // Prefer the player's habitual routes, but respond to court spacing.
    if(option%9===pref)score+=.38;
    if(reaching && ['turn','pivot','stretch','cross'].includes(move.step))score+=.28;
    if(front && ['raise','guide','hop','anchor'].includes(move.step))score+=.17;
    if(!front && ['lunge','scoop','brake','creep'].includes(move.step))score+=.17;
    if(move.step===book.step)score-=1.1;
    for(const [mate,choice] of squad){
      if(mate===p || mate.team!==p.team || !mate.on || choice.source!==source || choice.rally!==m.rally)continue;
      if(choice.id===move.id)score-=2*n;
      if(choice.step===move.step)score-=1.25;
    }
    if(score>best) {best=score;index=option;}
  }
  const act=options[index];
  squad.set(p,{source,id:act.id,step:act.step,rally:m.rally});
  return index;
}

function open(rig,source,key,pref) {
  const {m,p}=rig, a=p.act;
  const book=rig.coverBook??={count:{},last:{}};
  const index=select(m,p,key,book,source);
  const clip=playsBySituation[key][index];
  const dx=m.ball.x-p.x;
  const across=Math.abs(dx)>.45 ? dx : Math.abs(p.x)>.3 ? -p.x : (p.d.lefty?-1:1)*Math.cos(p.yaw);
  const side=across*Math.cos(p.yaw)<0 ? -1 : 1;
  const flight=m.dig ? m.dig.b?.tc??m.dig.tl : m.state==='pass'?m.setPlan?.ts:m.hit?.th??m.hit?.tc;
  const stop=key==='offer'?Math.min(a.start,flight):flight;
  const room=Number.isFinite(stop)?Math.max(0,stop-m.t):.87;
  const delay=pref[4]*Math.min(1,room/.90);
  // Use a small weight shift on a short flight. Don't cram a complete
  // two-step action into the last few frames before a block or a dig.
  const pace=.86+pref[4]+(clip.pattern[4]+clip.pattern[8])*.015;
  const duration=room-delay>=.60 ? Math.max(.55,Math.min(pace,room-delay-.068)) : Math.max(.34,Math.min(.55,room-delay-.02));
  const full=room-delay>=.60;
  return {key,id:clip.id,name:clip.name,source,rally:m.rally,side,index,
    start:m.t+delay,duration,full,book,complete:false,frames:0,last:m.t};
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
  if(!beat || beat.source!==source || beat.key!==key || beat.rally!==m.rally || m.t<beat.last) {
    beat=rig.coverBeat=open(rig,source,key,pref);
  }
  const clip=playsBySituation[key][beat.index];
  const t=m.t-beat.start, side=beat.side, speed=Math.hypot(p.vx,p.vz);
  const u=Math.min(1,t/beat.duration), elapsed=m.t-beat.last;
  beat.last=m.t;
  if(elapsed>.091)beat.cut=true;
  if(u<=0 || beat.done)return;
  if(elapsed>0)beat.frames++;
  if(!beat.counted && u>.16){
    beat.counted=true;
    const recent=beat.book.last[key], before=recent.indexOf(beat.index);
    if(before>=0)recent.splice(before,1);
    recent.unshift(beat.index);
    beat.book.step=clip.step;
    beat.book.count[key]=(beat.book.count[key]||0)+1;
  }
  if(u===1){
    beat.done=true;
    beat.complete=beat.full && !beat.cut && beat.frames>=10;
    return;
  }
  const moving=ease((speed-.58)/3.2);
  const weight=ease(u/.20)*(1-ease((u-.75)/.25));
  const draw=poseAt(clip,p.key,key,side,beat.full?u:.16+.38*ease(u/.74));
  const w=weight*(1-.34*moving)*(beat.full?1:.54);
  const b=draw.body;
  S.drop=(S.drop||0)+b[0]*pref[5]*w*(1-.53*moving);
  S.drr=16;
  S.cp={pitch:b[1]*pref[5]*w,roll:side*b[2]*w,tw:side*b[3]*w,
    bank:side*b[2]*w*.38,shift:side*b[4]*w*(1-.75*moving),nod:b[5]*w,
    ahead:b[6]*w*(1-.76*moving),turn:side*b[7]*w,tilt:-side*b[2]*w*.42};
  const close=key==='shade'||key==='close';
  S.offBall={id:clip.id,name:clip.name,stage:clip.stage,side,draw,u,
    w:weight*(beat.full?1:.56),span:pref[6],balance:1-moving*(close?.20:.57),close};
  if (beat.full) S.courtStep={draw,u,beat};
  if (weight>.6 && u<.79 && (key==='save'||key==='offer'||key==='close')) S.reaction=pref[7];
}
kin(style);
