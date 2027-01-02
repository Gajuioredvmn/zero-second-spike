// Direction notes for the actors. Entries describe a visible sporting
// habit and a pair of gestures. The numbers select a preferred opening,
// response and reset in mistakes.js. They are not the player's rating.
import { PLAYERS } from './config.js';
import { PROFILE } from './biography.js';

// Dominant arm, supporting arm, body, eyes. The two are played in order
// or as separate cues according to the incident and the rhythm of a take.
const styles={
  // 颶風
  ace:['hot',1,5,7,'拍兩下，握拳扛下下一球','lo.d.flat hip +pump.036x3 w8 n9','ch.i.fist:55,0,49 hip p7 r-5 w16'],
  setter:['clever',2,1,3,'雙手框出落點，再抬指示意','bf.u.five:20,0,50 bf.u.five:20,0,50 u-22','fh.u.one fl.d.soft u22 t-5'],
  quick:['sunny',6,9,2,'墊步卸力，抖鬆指尖','dn.Y.five rb.d.soft d.047 s.065 r8','fl.d.five fl.d.five ~waveB.85x3.5 w9'],
  lefty:['cool',4,6,2,'左手沿邊線描回球路','fr.f.one hip w-17 u-12','dn.n.one hang w12 n13 r-6'],
  elegant:['gentle',3,2,6,'撥順耳髮，展肩吐氣','er.i.soft hip t7 n9','dn.Y.soft back p-5 n-6 l.025 w16'],
  tower:['stoic',0,3,5,'收緊掌根，再逐指放開','fl.i.fist:30,0,0 hang n11','fl.D.five:30,0,0 hang ~roll.85x1.1 t-6 n8'],
  libero:['sunny',7,0,8,'壓低重心，側身招呼後排','knee dn.n.open h17 d.06 w-16','fr.u.five knee p12 u23 r5'],
  xia:['shy',8,7,3,'回看底線，低手拍三拍','dn.n.soft hang u28 t6','fl.d.flat hang +pump.028x3.6 n9 w8'],
  han:['cool',9,4,6,'抬手量高度，再收肘併步','hi.u.five hang n-13 r-6','bf.u.flat fl.d.flat s.06 w11'],
  tang:['prank',5,8,1,'假裝看向別處，再彈一下手指','cn.a.fist hip u24','bf.u.snap hip ~pin.78x2.4 u-17 t7'],
  // 鐵壁
  i_goggle:['clever',7,4,2,'扶鏡框，再圈出失守區域','tp.i.pinch hang t8','fr.f.pinch fl.D.soft u16 w8'],
  i_cannon:['fierce',4,7,0,'搓掌後急拍，出聲振作','ct.i.flat ct.i.flat n8 w-11','lo.d.flat lo.d.fist +pump.042x3.6 p8'],
  i_wall:['fierce',0,2,8,'對齊兩手，向同伴靠一步','fr.i.flat fr.i.flat n10 d.054','bf.u.five:0,0,45 fr.u.five s.067 w12'],
  i_violet:['gentle',6,4,9,'轉掌看手心，先確認隊友','fl.D.open hang n14 w-6','fc.u.soft dn.Y.soft u25 t-4'],
  i_wave:['sunny',1,5,3,'向場邊揚手，再找邊線','hi.u.open hip ~bye.65x2.7 u23','hip fl.d.flat n9 u-22'],
  i_giant:['stoic',9,8,2,'雙臂量距，再收回胸口','fr.p.five fr.p.five p4','cu.i.cup:44,0,0 cu.i.cup:44,0,0 p-4 n8'],
  i_libero:['shy',5,2,6,'沉肩換氣，沿地面劃過','dn.n.soft knee h16 r-9','fl.d.flat back w18 p9 n-6'],
  // 閃電
  b_shadow:['cool',2,9,4,'反手藏指，視線再換邊','back hip u21 r-4','bf.i.two hip u-18 w6'],
  b_wave:['dreamy',3,8,1,'慢慢攤掌，兩手隨吐氣落下','fc.D.cup fc.D.cup n7','lo.d.soft lo.d.soft +pumpB.024x1.5 p4'],
  b_spark:['prank',6,4,8,'指尖敲兩拍，腳跟搶下一拍','fc.f.one lo.d.flat +pump.033x3.3 w-9','rb.f.fist dn.Y.five d.055 s.05 r-8'],
  b_violet:['queen',8,3,6,'停指等一拍，抬肘要球','lo.d.one hip n12 t4','fh.u.flat hip w14 r-6'],
  b_cannon:['sunny',5,8,0,'先比沒問題，再把雙手托起','bf.u.ok hip u21 t-6','fc.D.cup:48,0,0 fl.D.cup p6'],
  b_wall:['hot',8,1,5,'確認隊形，分指前後排','fr.f.one hang w15 u18','fl.d.flat dn.n.one u-25 p8'],
  b_libero:['shy',1,4,8,'雙手報位，再長伸一臂','bf.u.five:25,0,56 fl.D.flat u24','fr.d.flat hang p13 w-16'],
  // 王冠
  c_shadow:['stoic',5,6,7,'指尖收筆，手腕輕轉','fc.i.pinch:44,0,0 hang n5','lo.d.one back w-17 r7'],
  c_queen:['queen',2,0,5,'順好髮梢，留一掌聽隊友','fo.a.flat hip n7','hip fl.D.open u-23 t-6'],
  c_giant:['dreamy',9,0,3,'望向球的最高點，慢伸雙掌','hip hip n-13 u-17','fh.T.five fh.T.five p-5 n-7'],
  c_goggle:['clever',0,6,9,'扶下巴，沿邊線推回落點','cn.a.fist back u-17','fl.f.one hip n15 u15'],
  c_violet:['fierce',5,1,2,'拍掉手汗，雙拳沉肩','lo.d.flat lo.d.flat +shakeM.026x2 n9','bf.i.fist:0,0,45 fc.i.fist p12 w16'],
  c_spark:['cool',7,3,0,'亮掌又合指，回頭找人','fc.u.five:38,0,0 hip t-8','bf.o.pinch hang u-24 w12'],
  c_libero:['clever',3,9,5,'環顧後排，平掌示意短球','hang dn.Y.soft u-32','fr.d.flat hip d.045 n10 u16'],
  // 潮汐
  t_chart:['clever',4,2,7,'貼耳聽完，再按下落點','er.i.cup hang u12','fl.d.flat hip +pump.038x2 n10 p6'],
  t_wake:['hot',3,6,9,'俯身拉臂，揚手再接一輪','fl.f.grip back h14 w-16','bf.u.five:30,0,52 lo.f.fist d.043 w11'],
  t_reef:['gentle',9,0,5,'側耳確認，雙掌靠近攔網縫','er.i.open hip u21 t-8','fc.u.flat fc.u.flat w-9 n5'],
  t_sail:['cool',1,7,8,'先伸非慣用手，再展開左肩','hip fr.u.flat w-18','sd.x.soft fl.d.flat p-4 w13'],
  t_rill:['gentle',2,8,4,'雙掌護膝，側步補到中間','knee knee d.065 h13 n7','lo.d.soft fl.d.flat w12 s.06'],
  t_bank:['sunny',4,3,7,'低手轉腕，輕快墊兩步','lo.f.grip lo.f.grip +pumpB.038x2.7 d.065','dn.Y.open rb.i.fist s.065 w-8'],
  t_pearl:['sunny',8,6,4,'收髮貼耳，轉頭追第二點','er.i.pinch hang t6 u-16','fl.d.soft fr.f.one w14 u18'],
  // 節拍
  r_tempo:['clever',6,3,8,'兩指交錯敲拍，指回右翼','fl.d.one fl.d.one +pumpM.034x3.3 n10','fr.f.two hip w12 u23'],
  r_brass:['fierce',9,5,1,'展肩吸氣，握拳再要一次','dn.Y.five dn.Y.five p-7 l.032','fh.u.fist hip w17 n-5'],
  r_sync:['prank',1,6,3,'腳尖點地，反手比半拍','hang rb.d.flat d.046 f.068 r6','bf.u.one:18,0,46 lo.d.flat w-16 t6'],
  r_echo:['shy',3,7,9,'手攏耳邊，回頭確認隊形','er.i.cup rb.d.soft t8','back dn.Y.soft u-26 w-9'],
  r_swing:['sunny',2,4,9,'斜身攤手，再擺臂收回','dn.Y.flat hip s.057 r10 w15','rb.i.fist dn.Y.soft r-7 w-14'],
  r_bass:['stoic',6,1,3,'腳跟停穩，兩側掌根下壓','hang hang n8 d.058','fc.d.flat fc.d.flat +pumpB.023x1.7 p8'],
  r_click:['hot',7,8,1,'左右點兩下，併前臂壓低','fl.d.two fl.d.two +pumpM.037x3.8 w12','fl.i.fist:-58,0,0 fl.i.fist:-58,0,0 p12 d.054'],
  // 松嶺
  p_stem:['stoic',7,9,2,'看過兩側，雙掌背收到腰後','fl.d.flat hang w13 u24','back back u-24 t6'],
  p_ridge:['hot',0,2,4,'向前踏實，招呼隊友跟進','knee lo.f.fist f.08 d.073 h12','fr.D.open rb.i.fist ~beck.80x2 p7'],
  p_ash:['dreamy',5,7,0,'遠望落點，兩手抬起再停住','fo.a.flat hang n-10 u12','bf.u.open:24,0,40 bf.u.open:24,0,40 t-5'],
  p_peak:['fierce',2,8,4,'左掌抓緊，沿線下拉','hi.i.claw hip n-9','lo.f.fist hip w-18 d.062'],
  p_leaf:['gentle',7,6,2,'低掌壓平，伸手接應隊友','lo.d.flat lo.d.flat p9 n9','fl.D.open hang w12 u19 t-6'],
  p_grove:['cool',5,2,7,'兩手平行，再將外掌收回','fl.i.flat fl.i.flat n8','cu.i.flat:38,0,0 fr.u.flat w16'],
  p_moss:['clever',8,0,4,'側頭聽音，平掌讓大家慢下來','er.i.five hang n-4 u-19 t7','fl.d.soft fl.d.soft +pumpB.027x1.4 p4'],
  // 極光
  f_lens:['clever',1,8,5,'量一次空隙，再換眼確認','bf.i.flat:18,0,45 bf.i.flat:18,0,45 t6','fc.f.two hang w-11 u-20'],
  f_dawn:['queen',6,5,0,'沿球縫轉指，抬手對線','fl.D.pinch rb.d.soft n15','fr.f.one:36,0,0 back n-6 u19'],
  f_arc:['sunny',0,7,5,'雙臂交替轉動，屈指報拍','fl.i.grip fl.i.grip +pumpM.042x2.8 w8','bf.u.two:24,0,40 lo.d.soft t6'],
  f_glint:['stoic',3,5,6,'拇指一按，兩臂往後拉','fc.i.thumb hip n13','back dn.n.fist p-6 w17'],
  f_prism:['gentle',1,3,8,'藏住左肩，掌心向外翻開','ch.i.cup:45,0,55 hip w-18','bf.u.five:23,0,53 fl.D.open t7 w10'],
  f_halo:['dreamy',7,1,4,'望向網頂，指尖逐點數步','fh.u.one hang n-14 u13','fr.f.three back +nodh.06x2 n5'],
  f_lux:['prank',8,2,6,'拇指彈指，側腰低手兜回','bf.i.snap:22,0,40 hang ~pin.82x2.7','fl.D.cup dn.Y.open w-15 s.065'],
  // 街頭三人組
  s_mei:['gentle',5,9,1,'回身招手，帶大家重新站好','bf.u.five:36,0,0 hang u24','fr.d.soft fl.d.soft w-14 p6'],
  s_chun:['clever',9,7,4,'托肘比方向，低頭找線','fc.f.one hip t8 w11','lo.d.flat back u-16 n16'],
  s_yue:['sunny',7,2,0,'拍拍大腿，朝夥伴揚掌','knee hang +pump.03x2 h14','fh.u.five hip u21 t-7'],
  s_ayu:['hot',6,0,3,'甩手放鬆，沉肩再上','dn.n.soft dn.n.soft +shakeB.043x2.1','rb.i.fist hip d.07 p10 w15'],
  s_mai:['hot',2,6,1,'雙掌輕壓，手腕輪流回勾','fc.d.flat fc.d.flat +pumpM.034x3','fl.i.grip rb.i.grip w-17'],
  s_hua:['gentle',8,5,1,'攏手放開，向同伴點頭','cu.i.cup:36,0,0 cu.i.cup:36,0,0 t5','dn.Y.open fl.D.open n10 u-17'],
  s_feng:['sunny',9,1,6,'開肩換氣，屈臂小跑兩步','dn.Y.soft dn.Y.soft p-6 n-8','fc.i.fist:63,0,0 rb.i.fist d.048 f.068 r6'],
  s_lan:['fierce',7,3,9,'壓住膝蓋再擺臂帶隊','knee knee h18 d.063','fl.f.fist back w18 n-6'],
  s_qing:['shy',9,2,3,'掌心拭汗，回頭小聲致意','fo.a.flat lo.d.soft t-7','bf.u.soft:44,0,50 back u19 n7'],
  s_ru:['clever',5,0,2,'攤開手分工，再豎一指','dn.Y.open dn.Y.open w13','fc.u.one:47,0,0 hip u-23'],
  s_ke:['dreamy',4,1,6,'看著手心，慢慢拂過額頭','fc.D.soft hang n15','fo.a.soft hip t5 w9'],
  s_dan:['shy',6,8,5,'扶住後頸，壓掌安定隊友','nape hang t-8','lo.d.open fr.d.open w-16 u-21'],
  s_shan:['fierce',8,4,3,'先量距離，再俯身搶一步','fr.i.cup fr.i.cup p5','fl.f.fist knee d.064 f.08 h15'],
  s_die:['sunny',3,6,5,'側身讓路，往胸前收手','dn.Y.open back w18 s.058','ct.i.grip:45,0,0 ct.i.grip:45,0,0 t6'],
  s_wen:['stoic',2,5,9,'雙臂平托，再將拳頭放下','fl.D.flat fl.D.flat p7','lo.f.fist lo.f.fist n8'],
  s_hai:['hot',5,0,8,'伸臂擋光，指向下一個落點','fo.a.flat hip n-6','fr.f.one dn.n.open w16 u14'],
  s_sha:['fierce',4,6,0,'拍開細沙，再舉雙拳','dn.n.flat dn.n.flat +shakeM.046x2.2 n8','fc.i.fist:42,0,0 fc.i.fist:42,0,0 w-12'],
  s_bo:['cool',9,6,3,'側抬手探風，再平掌收回','sd.Y.open hip u26','fl.d.flat back p8 w-13'],
  me:['hot',0,9,8,'抬掌認領，再低握拳重新站穩','bf.u.flat:15,0,32 hang p7','lo.f.fist rb.d.soft w-11 d.048'],
};
// Off-court interests translated into short, unarmed court gestures.
// The labels are also shown when scrubbing the scrapbook.
const echoes={
  ace:['翻掌扇風','bf.i.open:18,0,28 dn.Y.soft +wag.26x3.4 t-6 u15','fl.D.cup:40,0,0 lo.f.fist n9 w-13'],
  setter:['取景看線','bf.u.two:0,0,48 fh.u.flat u19 t-8','fr.f.one ct.i.cup w12 n5'],
  quick:['跟拍提踵','sd.Y.open lo.d.flat s.057 r-7 l.023','lo.d.five dn.Y.open +pump.048x3.3 d.046 p7'],
  lefty:['空手速寫','fc.f.one fl.D.soft +circ.034x1.6 n12','dn.n.one rb.i.grip u25 w16'],
  elegant:['轉肩展臂','ch.i.soft dn.Y.flat w-17 t6','sd.Y.soft fl.d.soft w12 r-7 l.025'],
  tower:['捏尖修枝','fc.i.pinch fl.D.cup n14 t7','fh.u.duo:0,0,42 lo.d.soft w13 ~sci.74x1.9'],
  libero:['壓肩滑步','lo.d.flat back d.062 s-.063 h15','back dn.Y.flat s.06 d.04 r-9'],
  xia:['舉掌遠眺','fo.a.flat dn.n.soft u26 p-4','lo.d.soft rb.i.grip w12 n6'],
  han:['分拍回看','fl.d.flat bf.u.five:32,0,48 n8','fr.f.five lo.d.flat p6 w-17'],
  tang:['揉腕轉圈','fl.f.pinch fl.D.cup +circ.042x1.8 n10','fc.f.one rb.d.flat w15 u19'],
  i_goggle:['掌邊排線','fl.D.open ct.i.pinch t8 n12','fr.f.pinch dn.n.flat u-12 w9'],
  i_cannon:['壓臂轉向','fc.i.grip fh.i.grip:35,0,0 w-18 r-6','fh.i.grip:35,0,0 fl.i.grip w13 p8'],
  i_wall:['雙掌比寬','fr.i.flat dn.Y.soft n9','cu.i.flat cu.i.flat p6 t-5'],
  i_violet:['繞腕鬆肩','fl.d.grip rb.i.cup +circ.038x1.8 n12','dn.Y.soft cn.a.soft u19 t7'],
  i_wave:['合掌定心','cu.i.cup:40,0,0 fl.D.soft t-5','ct.i.cup:40,0,0 ct.i.cup:40,0,0 w-14 n8'],
  i_giant:['空手托球','fl.D.ball fl.D.ball n14','fc.i.ball fc.i.ball p-5 n-6'],
  i_libero:['划臂吐氣','fr.d.open back p8 h9','lo.d.flat fr.d.open w-16 r7'],
  b_shadow:['手影換位','bf.u.fox:35,0,27 fl.d.soft u-16','back bf.u.five:40,0,31 u17'],
  b_wave:['傾掌收腕','fc.f.grip fl.D.open t-9 n8','dn.n.flat cu.i.cup:55,0,0 n-5 w8'],
  b_spark:['點掌打拍','fl.d.two lo.d.fist ~drum.92x3.4 n9','bf.u.one:23,0,20 fl.d.flat +pump.035x3.4 d.039'],
  b_violet:['壓掌吐氣','knee lo.d.open h13 d.046 n6','hip dn.Y.five w14 p-5 n-7'],
  b_cannon:['框出方格','fh.u.two fc.f.flat r6 u15','fl.D.open fc.i.pinch n11 t-6'],
  b_wall:['收肩上步','cu.i.grip:45,0,0 cu.i.grip:45,0,0 p8 d.049','fl.f.fist bf.u.fist:60,0,43 f.067 w-15'],
  b_libero:['在掌上畫路','ct.f.one fl.D.open +shake.047x1.9 n14','fr.f.flat rb.i.cup w-16 u16'],
  c_shadow:['抬腕收筆','fh.f.pinch hip w-13 t-9','fl.f.pinch back p8 w16'],
  c_queen:['指間交替','cu.i.pinch ct.i.pinch ~pinB.82x3 n7','er.i.lobe rb.i.soft t7 u-12'],
  c_giant:['追望高球','bf.u.five:50,0,40 hip n-15 u14','fh.i.ball fr.i.ball p-4 n-6'],
  c_goggle:['托頰思考','cn.a.soft lo.d.one n9 t-8','fc.D.open fc.D.open u-14 p6'],
  c_violet:['空拳試探','cu.i.fist:35,0,0 bf.u.fist:40,0,35 d.058 w-11','fr.f.fist rb.i.fist w19 p7'],
  c_spark:['指尖翻牌','fl.D.two back ~sci.8x2 n9','bf.u.pinch:32,0,52 dn.Y.soft u-19'],
  c_libero:['點出路線','dn.n.one fr.f.one w-14 u21','fc.f.two hip w11 h8'],
  t_chart:['掌根蓋印','fc.f.fist fl.D.soft n8','fl.d.flat rb.i.grip +pump.036x2.2 p9 h6'],
  t_wake:['拉臂過肩','fh.i.grip:40,0,0 fl.f.grip w14 p7','lo.f.grip cu.i.grip:45,0,0 w-16 r6'],
  t_reef:['俯身細看','knee fl.d.one h16 d.058 t-6','fc.i.pinch hip n9 u20'],
  t_sail:['比劃風向','bf.u.one:25,0,45 fr.i.flat n-8','fl.d.flat fh.i.pinch w13 r-6'],
  t_rill:['拉線收手','ct.i.pinch fl.D.open n12','dn.n.pinch fc.i.cup u21 w18'],
  t_bank:['小圈鬆腕','dn.n.grip dn.n.grip +turnB.043x2.4 l.027','fl.d.grip fl.d.grip d.054 p7'],
  t_pearl:['輕點耳側','er.i.lobe fl.D.cup t6 n6','fc.i.pinch dn.Y.five w-13'],
  r_tempo:['交替打拍','fl.f.grip fc.i.grip +pumpM.048x3.7 p6','fh.f.one lo.d.soft w16 u17'],
  r_brass:['轉指聽聲','er.i.cup fc.i.pinch t8','fc.f.pinch hip +circ.028x2.4 n8'],
  r_sync:['斜步打拍','dn.n.one rb.i.fist s.063 l.021','lo.d.flat sd.Y.open r-7 d.043 s-.048'],
  r_echo:['找出聲源','hip er.i.open u-23 t-5','bf.u.flat:28,0,46 dn.n.one u19 t5'],
  r_swing:['擺臂換重心','fl.D.cup back w15 s.057 r6','dn.Y.five fr.i.cup w-17 s-.062 r-8'],
  r_bass:['擺腕回正','lo.f.one back +shake.06x1.8 n10','cn.a.fist dn.Y.flat t-6'],
  r_click:['雙手按拍','fc.d.two fl.d.two ~drumB.85x3.7 n10','dn.n.fist ch.i.fist:45,0,43 w13 d.044'],
  p_stem:['沿線找位','fr.f.one fl.D.flat t9','fl.f.one hip +shake.048x1.7 n10 w-15'],
  p_ridge:['屈肘跨步','cu.i.grip:34,0,0 back d.045 f.053 h11','lo.f.grip fr.i.fist w-16 p9'],
  p_ash:['抬手追視','fo.a.open fl.D.open u-22 n-6','fr.i.one lo.d.grip w16 t-6'],
  p_peak:['攀握收肘','hi.u.grip rb.i.fist n-10','ct.i.hook:50,0,0 lo.f.grip d.062 w-13'],
  p_leaf:['壓平掌心','fl.d.soft fc.D.open n7','lo.d.flat dn.n.flat d.046 h10'],
  p_grove:['平行比距','fl.i.flat fr.i.flat n9','ct.i.two back w13 t-5'],
  p_moss:['側耳辨位','er.i.cup dn.n.one t9 u12','lo.d.soft bf.u.one:43,0,37 u-23'],
  f_lens:['舉指對焦','ey.i.pinch dn.n.soft t-7','fc.f.pinch fl.D.cup n13'],
  f_dawn:['舉掌對光','fh.u.five back n-10 u-18','bf.u.flat:0,0,42 rb.i.grip w15'],
  f_arc:['收臂壓低','fr.f.grip fl.f.grip p9 h12 d.047','dn.n.grip fc.i.grip u22 w-11'],
  f_glint:['拇指按下','fc.f.thumb lo.d.soft ~pin.75x2.2 n7','fr.i.grip:22,0,0 hip p7 w-13'],
  f_prism:['轉掌迎光','fh.i.pinch ct.i.cup t8 n-8','fr.f.open rb.i.pinch u-18'],
  f_halo:['點出星位','hi.u.one fl.D.open n-12','fc.i.one dn.n.one w-17 p6'],
  f_lux:['拇指彈放','ct.i.snap fl.D.cup ~snap.85x2.2 n10','fl.d.one back w16 p7'],
  s_mei:['整隊伸展','sd.Y.soft sd.Y.soft p-4 l.021','fr.d.open hip p7 u18'],
  s_chun:['仰望比高','fh.u.one dn.Y.flat n-12 u-16','ch.i.cup:45,0,40 hip t6'],
  s_yue:['提膝節拍','knee dn.n.five d.079 h12','dn.Y.open bf.u.flat:42,0,40 l.022 s.048'],
  s_ayu:['掂掌判重','fl.D.cup rb.i.fist +pump.036x2.3 n9','dn.n.flat fl.D.cup w16'],
  s_mai:['揉腕按掌','fl.d.grip fl.d.grip +pumpM.039x3.2 p8','lo.d.open fc.f.grip d.043 w12'],
  s_hua:['扶掌拈指','fc.i.pinch fl.D.flat t-7','fr.i.soft cu.i.cup:30,0,0 w15'],
  s_feng:['慢跑擺臂','lo.f.fist ch.i.grip:45,0,43 w-11 s-.047','fc.i.grip back w14 s.044'],
  s_lan:['伸手接力','back fr.D.open p10','fl.i.grip rb.i.grip w16 f.07'],
  s_qing:['回頭等人','lo.f.grip dn.n.soft w-17 u-27','bf.u.open:42,0,52 back ~bye.62x2.4 u-16'],
  s_ru:['分組報位','bf.u.two:27,0,43 dn.n.one u18','fr.f.one fc.i.three w-17'],
  s_ke:['指尖記數','fc.f.one fl.D.flat ~count.82x2.1 n11','lo.d.one hip p7 w-11'],
  s_dan:['確認隊呼','er.i.soft fc.D.open t5','fl.d.soft dn.Y.open w-14 p5'],
  s_shan:['抬臂上步','bf.u.fist:43,0,49 back h12 d.059','lo.f.fist fc.i.fist f.075 w-15'],
  s_die:['轉把側讓','fl.f.grip fr.f.grip s-.063 w-12','dn.n.open rb.i.fist s.054 r8'],
  s_wen:['托掌收攏','fr.D.flat fl.D.flat p7','cu.i.grip:55,0,0 ct.i.grip:50,0,0 n9'],
  s_hai:['側身看線','fo.a.flat hip w16 u24','fr.d.flat dn.Y.soft p6'],
  s_sha:['拍落細沙','lo.d.flat knee +pump.052x3.2 h11 d.049','bf.u.fist:45,0,47 rb.i.fist w16'],
  s_bo:['開臂平衡','sd.Y.open dn.n.flat r9 s.061','lo.d.soft sd.Y.flat r-7 s-.053']
};

const local={
  s_mei:['有耐心，先等夥伴集合','帶公園晨操'],s_chun:['眼尖，會記住每條路','散步認樹'],s_yue:['對隊友直來直往','跳晨間有氧'],
  s_ayu:['講求手感，出手乾脆','逛魚市'],s_mai:['做事一刻也不停','揉麵糰'],s_hua:['怕夥伴太自責','插花'],
  s_feng:['喜歡帶頭熱身','河堤晨跑'],s_lan:['喘也不喊停','越野接力'],s_qing:['累了也記得照應落後的人','黃昏慢跑'],
  s_ru:['工作先分好才放心','安排球敘'],s_ke:['先想清楚再開口','做筆記'],s_dan:['話少，怕同伴緊張','聽廣播'],
  s_shan:['動作快，說到做到','計時跑階梯'],s_die:['遇到窄路先讓人','騎車繞巷'],s_wen:['下手前先求穩','整理包裹'],
  s_hai:['喜歡挑戰逆風','看潮水'],s_sha:['越熱越起勁','沙灘體能訓練'],s_bo:['沉得住氣，擅長觀察','衝浪']
};
export const cast=Object.keys(styles);
export function styleFor(key,voice) {
  const source=voice||PLAYERS[key]?.voice;
  const custom=key==='me'||!Object.hasOwn(styles,key);
  const base=custom ? (Object.hasOwn(echoes,source)?source:'ace') : key;
  const [mood,a,b,c,habit,one,two]=styles[base];
  const [temper,hobby]=local[base] || PROFILE[base];
  const [echo,first,last]=echoes[base];
  if(!custom)return {key,mood,a,b,c,habit,one,two,temper,hobby,echo,first,last};
  // The created athlete inherits a chosen nature. Keep a distinct first
  // beat in either pair, even when the inspiration is on the same team.
  return {key,mood,a,b,c:styles.me[3],habit:'抬掌認領，'+habit.split('，').at(-1),
    one:styles.me[5],two,temper,hobby,echo,first,last:styles.me[6]};
}
