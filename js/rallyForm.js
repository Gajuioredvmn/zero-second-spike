// Additional movement on the approach and recovery of a complete play.
// Degrees in the lead player's frame: trunk pitch, side bend, turn,
// leading elbow opening, trailing elbow opening, counter-rotation of chin.
// Each pair is a single choice. Keep the original pose for collision queries.
const forms = {
  strike: [
    ['收肩蹬伸', [10, 2,-6, -8,-11, 3], [ 6,-2, 8, 8, 6,-4]],
    ['外肩領跳', [ 2, 7,11,  7, -6,-5], [ 4,-5,-7,-5,11, 4]],
    ['長擺引臂', [ 5,-3,-9,  3, 14, 3], [ 9, 3, 4, 5,-8,-3]],
    ['短步拉弓', [-6, 2, 6, 12,  5,-2], [11,-3,-9, 0, 5, 5]],
    ['側身換肩', [ 4,-6,12, -5,  9,-5], [ 3, 6,-9,11, 2, 5]],
    ['挺身提肘', [-3, 4,-4, 15, -4, 1], [ 8,-1, 8,-7,11,-4]]
  ],
  set: [
    ['屈身托起', [ 9, 0, 2,-10,-10,-2], [-6, 1, 1, 9, 9, 0]],
    ['讓肩迎球', [ 1, 6,10,  4, -8,-6], [ 2,-4,-7,11,-3, 3]],
    ['展肘挺胸', [-4,-1,-3, 12, 13, 2], [ 5, 1, 5,-6,-6,-4]],
    ['側跨調整', [ 4,-6,-9, -5, 12, 6], [-3, 4, 7, 6, 1,-4]],
    ['沉肘後送', [ 5, 2,-4,-13,  3, 1], [-5,-2, 9, 1,13,-4]],
    ['提肩轉正', [-2, 3, 9, 10, -6,-4], [ 3,-3,-5, 2, 8, 2]]
  ],
  dig: [
    ['沉身卸力', [10, 0, 1,-10,-10, 0], [-6,-1, 0,11,11, 0]],
    ['斜跨送肩', [ 3, 7,12,  2, 11,-6], [ 1,-5,-9, 7,-3, 5]],
    ['側肩讓球', [ 2,-5,-9, 12, -3, 6], [ 5, 3, 5,-5,12,-4]],
    ['低探收臂', [ 9, 4,-4, -8, 10, 2], [-2,-5,10,12, 2,-6]],
    ['開肩平衡', [ 1,-3, 5, 11, 14,-3], [ 7, 3,-7,-6, 5, 4]],
    ['收肘轉身', [ 6, 3, 9, -5,-12,-4], [ 1,-6,-9, 5,12, 5]]
  ]
};

// Pick from the visible play, never the future attack target or result.
// Each athlete has her own cycle per skill. Only consume choices which
// were actually shown, so a decoy cancelled immediately costs nothing.
export function rallyForm(rig,S) {
  const {p,m}=rig;
  const kind=S.strikeStyle?'strike':S.digStyle?'dig':S.netStyle && !S.netStyle.id.startsWith('net:wall') &&
    !S.netStyle.id.startsWith('net:close')?'set':null;
  if(!kind || S.missedDig || S.kick || S.nofoot || S.hold || S.ik?.w>0 || S.ik?.j>0 ||
     S.ik?.f>0 || rig.c.joined>.1 || rig.c.matchPose)return;
  const phrase=kind==='strike'?rig.strikeMotion:kind==='dig'?rig.digPhrase:rig.netPhrase;
  if(!phrase || phrase.act.whiff || phrase.act.none!=null || phrase.act.style==='leave')return;
  const weight=S[kind==='set'?'netStyleWeight':kind+'StyleWeight'];
  if(!(weight>.001))return;
  const {act,side}=phrase;
  if(!phrase.formChoice){
    const book=rig.formBook??={}, rows=forms[kind];
    const history=book[kind]??={recent:[],count:0};
    const lane=(p.vx||0)*Math.cos(p.yaw)-(p.vz||0)*Math.sin(p.yaw);
    const chase=Math.abs(lane)>1.5 || act.how==='lunge' || act.style==='dive';
    // Normal single matches and the league may pass an undefined seed.
    // Reuse the animator's existing draw, without consuming a game RNG value.
    const start=m.opt?.seed??Math.floor((rig.seed||0)*0x100000000);
    const seed=(start+11*p.d.no+17*(m.rally||0)+5*history.count+(p.d.lefty?3:0))>>>0;
    const options=rows.map((_,i)=>i).filter(i=>!history.recent.includes(i));
    const suitable=options.filter(i=>chase ? Math.abs(rows[i][1][1])>=4 : Math.abs(rows[i][1][1])<5);
    const pool=suitable.length?suitable:options;
    const i=pool[seed%pool.length];
    phrase.formChoice={i,history};
  }
  const {i,history}=phrase.formChoice;
  if(weight>.18 && !phrase.formChoice.used){
    phrase.formChoice.used=true;
    history.recent.unshift(i);
    history.recent.length=Math.min(4,history.recent.length);
    history.count++;
  }
  const [name,enter,exit]=forms[kind][i];
  const after=m.t>act.tc;
  const pose=after?exit:enter;
  return S.technique={id:kind+'-'+i,name,side,weight,pose};
}
