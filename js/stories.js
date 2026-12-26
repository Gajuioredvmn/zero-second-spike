// Four exchanges per album entry. Both players stay in the same room.
// Times in the gesture tracks are relative to the start of a line.
const actions = {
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
const wait = ['hang.soft lo.n.soft', 'lo.n.soft hang.soft', 'rb.P.soft hang.soft', 'fl.P.soft hang.soft'];

function scene(t, bg, pair, beats) {
  const p = beats.map(([w,text,move,face,listen], i) => {
    const who = pair.map((k,j) => {
      const active = j===w, side = j ? -1 : 1;
      const [start,gesture,end] = active ? actions[move] : [
        wait[(i+j)%4], wait[(i+j+1)%4]+' n5 p3', wait[(i+j+1)%4]+' n-1 p1'
      ];
      return {k, x:-side*.39, yaw:side*(j?36:42), z:j?-.035:.035,
        f:active?face:listen, s:'0 '+start, gesture, end,
        at:[side*.39,1.61,.12], seed:(k.charCodeAt(0)*.037+j*.41)%1};
    });
    return {bg,who,fr:[0,1.42,1.2],say:[{w,t:text,x:w ? .33 : .67,y:.66,max:.56,s:.84}],duration:Math.max(2.05,1.04+.105*text.length)};
  });
  return {t,p};
}

export const STORIES = {
  open: scene('第一球給我', 'gym', ['ace','setter'], [
    [0,'曜晴，第一球給我。','own','bold','think'],
    [1,'鐵壁兩個人都在等妳耶。','two','smirk','focus'],
    [0,'那我把她們帶走。妳看中間。','line','grin','oh'],
    [1,'懂了。妳喊大聲點，我給小羽。','nod','warm','grin'],
  ]),
  d1: scene('中間那一球', 'locker', ['libero','quick'], [
    [1,'剛才那顆短球，我也衝過去了。','shy','worry','calm'],
    [0,'我聽見妳喊，才敢收手啊。','offer','warm','oh'],
    [1,'那下次我喊「短」，後面交給妳？','short','focus','grin'],
    [0,'好。妳只管往前，我在妳背後。','own','bold','relief'],
  ]),
  d2: scene('慢半拍', 'gym', ['tower','han'], [
    [1,'閃電一跑快攻，妳怎麼還蹲著？','ask','think','calm'],
    [0,'上一次我跟著跳，球從旁邊飛走了。','line','bitter','focus'],
    [1,'所以妳在等舉球員的手？','high','oh','warm'],
    [0,'嗯。球離手，我再封她的斜線。','close','bold','grin'],
  ]),
  d3: scene('左手這一側', 'locker', ['lefty','setter'], [
    [0,'右邊那顆，可以再往標竿一點嗎？','line','focus','think'],
    [1,'我怕太開，妳追不到。','short','worry','warm'],
    [0,'我左手打呀。多半步，才有直線。','offer','smirk','oh'],
    [1,'好，熱身先給妳三球。妳說停我才停。','promise','grin','grin'],
  ]),
  d4: scene('替補席的眼睛', 'gym', ['xia','ace'], [
    [0,'阿颯，鐵壁的手又往裡收了。','close','focus','think'],
    [1,'難怪我一直看不到縫。妳在哪裡看見的？','ask','oh','grin'],
    [0,'板凳最旁邊。沿著邊線看，超清楚。','line','grin','warm'],
    [1,'下次妳上去打，換我在那裡提醒妳。','offer','warm','shy'],
  ]),
  d5: scene('聽得見', 'locker', ['tang','elegant'], [
    [0,'我在場邊喊破喉嚨，妳聽得到嗎？','call','worry','warm'],
    [1,'「後面空了！」連喊了兩次。','two','smirk','oh'],
    [0,'那妳怎麼還往前打？','ask','think','grin'],
    [1,'她們也聽到了呀。全往後退了。','grin','laugh','haha'],
  ]),
  eve: scene('決賽前夜', 'night', ['ace','setter'], [
    [0,'要是明天第一球就被攔下來呢？','shy','worry','calm'],
    [1,'妳還記得開季第一球怎麼說的嗎？','ask','warm','think'],
    [0,'「第一球給我。」','own','shy','warm'],
    [1,'那就再喊一次。第二球我也給妳。','two','bold','relief'],
  ]),
  cup: scene('最後一球之後', 'gym', ['setter','ace'], [
    [1,'哨音都響了，我還在找下一球。','ask','oh','grin'],
    [0,'我也是，手都舉起來了。','high','laugh','warm'],
    [1,'曜晴，這次真的拿到了。','promise','relief','relief'],
    [0,'嗯。走，去抱抱大家！','call','grin','haha'],
  ]),
  next: scene('下一次開季', 'locker', ['ace','setter'], [
    [0,'我一直在想，最後那球換條線呢？','shy','bitter','worry'],
    [1,'明天陪妳再練。今天先把肩膀冰敷好。','offer','warm','relief'],
    [0,'那下個賽季，第一球……','own','shy','smirk'],
    [1,'知道啦。給妳。','nod','grin','warm'],
  ]),
};
