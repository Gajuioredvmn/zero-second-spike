// An action is a single choice for the entire reception. Each row carries a
// body line entering the ball and its own route out. The existing solver
// owns the interval between them, including the whole prone/support phase.
// [forward bend, lean towards ball, yaw, near/far shoulder lift,
//  near/far arm opening, chin, look across]. Degrees, relative to lead side.
import { FORM } from './ink7.js';

const lines = {
  serve: [
    ['收肩迎飄球再向內補位', [4,1,5,3,3,2,2,-3,-4], [2,-4,-9,1,5,3,12,-3,-6]],
    ['展臂穩接後抬頭跟傳', [1,2,-3,1,1,11,10,-4,2], [-7,0,2,-2,-2,6,6,-4,3]],
    ['側肩讓球再回正', [0,5,10,1,6,5,9,1,-5], [5,-2,-4,4,1,10,2,-4,1]],
    ['壓低迎發後兩臂外平衡', [8,0,-2,0,1,4,1,-5,1], [0,2,3,3,2,13,11,-2,-4]]
  ],
  drive: [
    ['迎重球收肘後回抬', [7,1,1,5,5,1,1,-4,0], [-6,-1,-2,-3,-3,8,6,4,-3]],
    ['順勢卸肩轉回中線', [2,5,6,0,5,4,2,-1,-2], [3,-5,-11,4,1,8,12,-1,-6]],
    ['雙肩前壓後放開外臂', [6,0,-4,5,4,3,3,-3,4], [4,4,6,0,4,2,14,1,-4]],
    ['架穩後縮身重新護球', [-1,2,4,1,2,8,7,2,0], [8,0,-2,4,4,3,3,1,3]]
  ],
  flank: [
    ['側跨送肩後扭身看球', [3,7,8,-2,5,5,7,-3,-4], [0,-6,-12,4,1,7,11,-3,-5]],
    ['外側壓肩後直起追傳', [6,6,1,-4,3,3,10,-4,0], [-6,1,-4,1,1,8,4,-4,-3]],
    ['轉胸追球收肘回中', [2,3,12,3,0,8,4,0,-7], [6,-2,-7,1,3,2,4,-4,2]],
    ['斜探後張臂穩住側移', [5,4,5,0,4,7,6,-1,0], [2,4,-4,2,1,14,12,-3,-7]]
  ],
  short: [
    ['俯身追短球抬肩煞住', [9,0,2,1,2,7,8,-4,1], [-4,0,0,5,4,13,11,1,0]],
    ['往前探球後回身讓路', [5,3,7,-2,4,2,8,-2,-3], [5,-4,-10,4,1,6,12,-3,-6]],
    ['雙臂先收再跟球站直', [6,0,-1,4,4,1,1,-3,2], [-6,2,5,0,2,6,3,-5,-2]]
  ],
  high: [
    ['抬頭托高再降肘', [-6,1,0,5,5,6,6,-3,0], [5,0,2,-4,-4,2,3,1,-2]],
    ['側身讓出頭頂再轉肩', [-3,4,8,2,5,4,9,-5,-5], [1,-4,-9,-2,2,8,4,-1,-4]],
    ['仰接後單側展臂跟球', [-4,0,-5,3,2,10,4,-6,3], [-2,2,6,3,-2,11,1,-3,-4]]
  ],
  dig: [
    ['低身看球再分臂跟進', [7,1,1,0,1,2,2,-4,0], [4,1,0,2,2,12,11,-1,0]],
    ['轉胸墊球後外肩繞回', [3,2,7,1,3,5,7,-1,-4], [1,-4,-9,5,-2,7,3,-3,-2]],
    ['展肘兜球抬身找舉球員', [1,2,-2,3,4,8,10,0,4], [-5,0,4,0,1,2,4,-4,5]]
  ],
  dive: [
    ['向前撲救後抬胸找球', [8,1,1,3,3,2,2,-5,0], [-7,0,0,-2,-2,6,6,-6,0]],
    ['俯衝救球後回身補位', [5,3,6,-1,3,3,8,-2,-3], [3,-5,-12,2,5,9,12,-3,-6]],
    ['雙臂前撲低位再架臂', [6,0,0,2,1,8,7,-2,0], [7,0,3,4,4,3,3,-5,-1]]
  ],
  slide: [
    ['探肩滑救後側看回球', [5,5,9,-1,4,4,8,-4,-4], [1,-5,-11,2,4,8,6,-3,-7]],
    ['單手滑救後展臂煞穩', [8,3,4,3,0,3,6,-3,0], [3,1,0,1,2,13,14,-3,0]],
    ['側伸滑救抬肩再起', [3,6,3,-2,4,4,10,-2,1], [-6,2,4,5,1,7,2,-4,-2]]
  ],
  roll: [
    ['側滾起身後轉肩回看', [4,4,9,-1,4,8,3,-2,-3], [0,-5,-10,4,1,11,6,-3,-6]],
    ['收肩滾救再護住身前', [7,3,4,3,4,2,1,-3,-2], [6,2,3,3,3,2,4,-5,-3]],
    ['順勢翻滾後伸展回正', [3,5,6,0,3,3,9,-1,-2], [-5,0,-2,-1,-1,12,12,-3,2]]
  ],
  sit: [
    ['坐倒後側肩帶回', null,[4,-4,-11,2,5,4,9,-4,-5]],
    ['坐倒後低頭收臂起身', null,[8,0,2,4,4,1,2,3,-2]],
    ['坐倒起身張肘找球', null,[-4,2,4,2,1,12,10,-5,3]]
  ],
  early: [
    ['提早伸臂後鬆開', null,[-3,1,1,-3,-3,12,11,5,0]],
    ['提早合臂後側身收住', null,[4,-2,-8,1,3,3,8,3,-4]]
  ],
  late: [
    ['失去接點後轉頭追球', null,[2,2,7,1,2,4,6,4,8]],
    ['錯過來球俯身收肘', null,[7,0,-2,3,3,2,1,5,1]]
  ]
};
export const digStyleNames={};
for(const [group,rows] of Object.entries(lines)) {
  rows.forEach(([name],i)=>{ digStyleNames['dig:'+group+'-'+(i+1)]=name; });
}

function smooth(x) {
  x=Math.max(0,Math.min(1,x));
  return x*x*(3-2*x);
}
function incoming(a,d) {
  if(a.style==='sit')return 'sit';
  if(a.style==='dive')return a.how==='slide'||a.p?.y<.32?'slide':a.how==='roll'?'roll':'dive';
  if(a.style==='over')return 'high';
  if(a.how==='lunge')return 'flank';
  if(a.brace || d?.spd>=17 || d?.special)return 'drive';
  if(a.how==='stepin' || d?.info?.kind==='tip')return 'short';
  return d?.info?.serve?'serve':'dig';
}
function choose(rig,a,group,t) {
  const {p}=rig,form=FORM[p.key]||FORM.quick;
  const lead=(rig.left??p.d?.lefty)?1:-1;
  // Lunge/slide side belongs to the match. Only fall back to local ball
  // direction when the player was not assigned a shoulder by the match.
  const dx=a.p && (a.p.x-p.x)*Math.cos(p.yaw)-(a.p.z-p.z)*Math.sin(p.yaw);
  const side=Math.abs(a.sd)===1?a.sd:Math.abs(dx)>.08?Math.sign(dx):lead;
  const book=rig.digChoices??={};
  const n=lines[group].length;
  // One local counter per family. No match RNG, no re-roll during a pause.
  const j=book[group]??(((p.d?.no||0)+Math.round(form[2]*30)+
    (p.role==='L'?2:0)+(side===lead?1:0)+n*6)%n);
  const [name,entry,exit]=lines[group][j];
  const id='dig:'+group+'-'+(j+1);
  return {act:a,group,form,side,entry,exit,label:{id,name},entered:t,next:(j+1)%n};
}

// A compact shoulder-to-spine phrase, eased at both ends. The neck counters
// early; the free arm trails the trunk. Never steer the waist or touch IK.
function pose(rig,S,c,row,t,start,end,out) {
  const [front,bank,yaw,lift,back,open,wing,nod,turn]=row;
  const [prep,,width,,load,finish]=c.form;
  const span=end-start;
  if(span<.115 || t<=start || t>=end)return;
  const u=(t-start)/span, peak=(out?.52:.48)-.36*((out?finish:prep)-1);
  const pulse=lag=>smooth(u/(peak+lag))*smooth((1-u)/(1-peak-lag));
  // A slide may leave only four frames after the support hand lifts.
  // Keep the opening small but readable instead of racing both arms.
  const fade=smooth((t-c.entered+.006)/.095)*(c.rising!=null
    ? .34+.66*smooth((span-.115)/.15) : smooth((span-.115)/.125));
  const w=pulse(0)*fade;
  if(w<.002)return;
  const sd=c.exitSide??c.side, near=sd===1?6:13,far=19-near;
  const braced=Math.max(S.ik?.f||0,S.ik?.j||0,rig.c?.joined||0);
  const arm=pulse(.095)*fade*(1-braced)*(S.guard?.46:1);
  const drive=w*front*(.5+.5*load),lean=-sd*bank*w,twist=sd*yaw*w;
  const gaze=pulse(-.09)*fade;
  (S.add??=[]).push(
    [1,.27*drive,.35*lean,.23*twist],
    [2,.42*drive,.38*lean,.39*twist],
    [3,.31*drive,.27*lean,.38*twist],
    [4,nod*gaze,-.52*lean,sd*turn*gaze],
    [near,0,sd*lift*arm,-.23*twist*arm],
    [far,0,-sd*back*arm,.18*twist*arm],
    [near+1,0,sd*open*arm*(1+width)],
    [far+1,0,-sd*wing*arm*(1+width)]);
  // A blocked or redirected ball can cancel the provisional attempt.
  // Advance the rotation only after this motion reaches a visible frame.
  if(!c.shown)rig.digChoices[c.group]=c.next;
  c.shown=true;
  S.digStyle=c.label;
  S.digStyleWeight=w;
}

export function digStyle(rig,S,t) {
  const {p,m}=rig;
  if(!p.on||!m||m.hold||m.over||p.air||S.kick||S.hold||S.exchange||S.solo||
      S.cp||S.nofoot||S.offBall||S.strikeStyle||S.netStyle||S.ik?.w>0||rig.wince)return;
  const justEnded=m.state==='point';
  if(!justEnded&&m.state!=='pass'&&m.state!=='set'&&m.state!=='toss')return;
  // A pass may already have put her in the attack queue. Follow the same
  // active fall used in Animator.choose(), then yield to the new assignment.
  const falling=p.fell && t<p.down+.12;
  const a=falling?p.fell:p.act.k==='recv'?p.act:rig.tail;
  if(a?.k!=='recv' || !Number.isFinite(a.tc) || a.style==='leave' ||
     a!==p.act&&!falling&&(p.act.k==='set'||p.act.run||p.act.k==='blk'))return;
  const before=t<a.tc,dive=a.style==='dive',floor=dive||a.style==='sit';
  const failed=S.missedDig || rig.missedDig===a || a.whiff || a.none!=null;
  // A missed ball may hit the floor before a follow-through starts. Last
  // frames belong only to this attempt, never to the following reaction.
  if(justEnded && (!failed || a!==p.act || before || t>=m.stT+.18))return;
  if(before&&failed&&(!a.whiff||floor))return;
  if(!before&&!floor&&m.lastTouch!==p&&!failed)return;
  let c=rig.digPhrase;
  const reaction=failed?(a.whiff?'early':'late'):a.style==='sit'?'sit':null;
  if(c?.act!==a) {
    c=rig.digPhrase=choose(rig,a,reaction||incoming(a,m.dig),t);
  } else if(reaction&&reaction!==c.group) {
    // Falling or missing can replace the finish, never count it twice.
    const old=c;
    c=rig.digPhrase=choose(rig,a,reaction,t);
    if(old.shown)c.label=old.label;
    // A seated landing still belongs to the pass that put her there.
    c.formChoice=old.formChoice;
  }
  if(before && a.whiff) {
    pose(rig,S,c,c.exit,t,c.entered,Math.min(a.tc-.13,c.entered+.34),true);
    return;
  }
  if(before) {
    const end=a.tc-(dive?.315:.211);
    if(c.entry)pose(rig,S,c,c.entry,t,Math.max(a.t0,end-.5),end,false);
    return;
  }
  let start=a.tc+(a.style==='over'?.128:.245), end=a.tc+.525;
  if(failed&&!floor) {
    // On late input, eyes and shoulders follow the ball that passed her.
    // An early hand release is already visible, so don't repeat it.
    if(a.whiff && c.entered<a.tc-.245)return;
    start=a.tc+.125;
    end=Math.min(a.tc+.39,justEnded?m.stT+.178:Infinity);
  }
  if(floor) {
    if(!falling || rig.rescue?.a===a && rig.rescue.j)return;
    // A foot plant can finish on different frames for a roll, dive or
    // pancake. Do not tilt a support shoulder while any hand is still down.
    const wp=rig.c?.wp;
    if(!wp?.[16] || wp[0].y<.42 || Math.min(wp[9].y,wp[16].y)<.21)return;
    if(c.rising==null){
      c.rising=t;
      // Recover from the shoulder actually used by the final reach.
      if(rig.rescue?.a===a && rig.rescue.md!=null)c.exitSide=rig.rescue.md?-1:1;
    }
    start=Math.max(c.rising,p.down-(a.style==='sit'?.46:.18));
    end=p.down+.115;
  }
  pose(rig,S,c,c.exit,t,start,end,true);
}
