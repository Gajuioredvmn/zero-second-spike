// One continuous phrase per set/block. The three drawings are the plant,
// the transfer, and the recovery. Ball contact belongs to the existing rig.
// Pitch, lateral lean, turn, two shoulder heights, two elbow openings (deg),
// outside-foot width and forward travel (cm). Local to the lead shoulder.
import { FORM } from './ink7.js';

const sets = [
  ['收下巴沉肩再抬肘', [10,1,-3,-7,-5, 4, 6,4,5],[-4,-2, 2, 8, 6, 9, 5, 2, 3],[ 4, 2,-6,-6,-2, 6, 9]],
  ['小跨步側移回正',   [ 3,8,11, 1,-6,10, 1,8,3],[ 2,-3,-5, 6, 5, 4,10, 4, 2],[ 5,-3,-7, 3,-4, 2,11]],
  ['先開外肘再併肩',   [ 0,3,-8, 6,-3,14, 3,3,-5],[ 4, 1, 3, 1, 7, 2, 9, 2,-1],[-3, 1, 8,-2,-4,10, 3]],
  ['後撤一步挺身托球', [ 5,-5,4,-3, 2, 1,11,4,-9],[-7, 2, 5, 6, 3, 7, 6, 3,-5],[ 6, 4,-4,-4,-6, 7, 8]],
  ['側肩領步抬胸',     [ 6,4,13, 5,-2, 3,10,6,6],[-5, 3,-2, 8, 3, 6, 2, 2, 4],[ 0,-5, 8,-6, 4,12, 3]],
  ['張肘緩衝再上提',   [ 2,-2,3, 2, 4,10,11,5,2],[ 7, 2,-4,-5,-3, 2, 1, 5, 2],[-6, 2,-2, 7, 8, 4, 4]],
  ['短步壓低再轉正',   [ 2,6,-8,-3, 7, 6, 2,5,7],[ 9,-2, 7,-4,-2, 9, 4, 4, 4],[ 2,-5,-7, 4,-3, 5, 9]],
  ['先立內肩再展臂',   [-3,-4,2,-2, 8, 2, 4,2,-3],[ 4, 3,-7, 2, 2,12,11, 3, 1],[ 4, 4,10,-4,-3, 7, 2]]
];
const low = [
  ['低身撤腳送臂', [ 5,-4, 8, 2, 1,9, 3,6,-7],[10, 2,-3,-6,-4, 2,4,6,-3],[ 1, 4,-5, 5, 5, 3,3]],
  ['側跨轉肩低托', [ 4, 7,-5, 6,-4,3, 8,9, 1],[ 6, 1, 7,-3, 2, 5,2,5, 3],[ 3,-5, 6,-6, 2, 8,4]],
  ['前探屈身托起', [10, 2, 4,-6,-7,7, 6,2, 9],[ 2,-3, 2, 3, 4, 3,1,2, 6],[-3, 1,-3, 6, 6, 6,6]],
  ['讓肩再低手推送',[3,-3,-10,1, 5,1,10,4,-3],[ 7, 5,-1, 3,-5, 4,6,3, 1],[ 3, 2, 8,-1,-3,11,2]]
];
const walls = [
  ['沉身提肩直上', [10, 1, 1,-6,-7,3, 2,6, 0],[-4, 0, 0, 8, 8, 3, 3,5, 0],[ 7, 0, 0,-6,-6, 4, 5]],
  ['收肘後展肩封網',[ 5,-2, 4, 1, 3,-3,-2,3, 4],[ 1, 3,-2, 5, 6, 9, 8,3, 2],[ 4,-3, 5,-2,-5, 6, 3]],
  ['讓內肩再夾肘', [ 2, 5,-7, 3,-5,8, 2,5,-3],[ 5,-2, 4, 2, 7, 2, 1,2, 1],[ 7,-3,-5,-5, 2, 3, 7]],
  ['提臂後短促下蹲',[ 0, 0,-2, 7, 7,5, 6,4, 2],[10, 1, 1,-4,-4, 1, 2,6, 2],[ 2, 3, 7,-6, 1, 6, 2]],
  ['外肩探出再轉正',[ 7, 4, 9, 5,-3,3, 8,3, 6],[ 1,-2,-3, 6, 4, 5, 3,3, 3],[ 6, 4,-7, 1,-4, 4, 8]],
  ['雙肘微開蹬起', [ 5, 1,-1, 0, 2,9,10,6,-3],[-4, 1, 2, 6, 6, 1, 1,3,-1],[ 8, 1, 4,-5,-7, 3, 4]]
];
const close = [
  ['橫移收肩併攔', [ 4, 7,10,-4, 3, 1,10,8, 3],[ 7,-3,-4, 5, 1, 5, 2,3, 2],[ 5,-4, 8,-6, 1,10, 2]],
  ['跨步引肘再轉正',[ 6, 4,-9, 4,-3,11, 3,6,-6],[ 2, 1, 5, 3, 7, 2, 6,4,-2],[ 3, 2,-8, 3,-4, 4, 8]],
  ['外腳煞停抬臂', [ 2,-5, 6, 2, 5, 7, 3,9, 2],[ 9, 3,-3,-3,-5, 3, 6,5, 3],[-3, 1,-5, 5, 4, 5, 3]],
  ['追步低肩補空隙',[ 8, 6, 3,-5,-3, 4, 9,7, 7],[-2,-2,-2, 6, 8, 2, 2,3, 4],[ 6, 4, 5,-4,-2, 8, 5]],
  ['側身合步挺背', [ 2, 3,12, 6,-5, 2, 7,4,-4],[-5, 1,-4, 4, 3, 6, 5,3, 2],[ 7,-1,-5,-5,-4, 5, 5]],
  ['內肘先提外腳跟上',[ 4,4,-5,-2, 6, 6, 3,7, 1],[ 3,-3, 3, 7, 1, 2, 7,2, 1],[ 5, 2, 6, 2,-6, 3,10]]
];
const groups={sets,low,walls,close};
export const netNames={};
for(const [key,rows] of Object.entries(groups))rows.forEach((row,i)=>{
  row.label={id:'net:'+key+'-'+(i+1),name:row[0]};
  netNames[row.label.id]=row[0];
});
function ease(x){
  x=Math.min(1,Math.max(0,x));
  return x*x*(3-2*x);
}
// Reserve distinct drawings across teammates in the same closing step.
// Store only the motion id, never a reference to the attack or its target.
const courts=new WeakMap();
function choose(rig,a,t,block){
  const {p,m}=rig;
  const dx=(p.vx||0)*Math.cos(p.yaw||0)-(p.vz||0)*Math.sin(p.yaw||0);
  const side=Math.abs(dx)>.6?Math.sign(dx):p.d?.lefty?1:-1;
  const line=block?(Math.abs(p.vx)>1.15?'close':'walls'):
    a.how==='bump'?'low':'sets';
  const rows=groups[line],n=rows.length;
  // Independent clocks: even a short recovery cannot starve another family.
  const book=rig.netHistory??={};
  const recent=book[line]??=[];
  const seed=(m.opt?.seed||0)+(p.d?.no||0)*11+(m.rally||0)*5+(p.slot||0)*3;
  let i=(seed>>>0)%n;
  let squad;
  if(block){
    squad=courts.get(m);
    if(!squad)courts.set(m,squad=new Map());
  }
  for(let j=0;j<n;j++,i=(i+1)%n){
    if(recent.includes(i))continue;
    let reserved=false;
    if(squad)for(const [mate,last] of squad){
      if(mate!==p&&mate.team===p.team&&mate.on&&mate.act===last.act&&last.row===rows[i]){
        reserved=true;
        break;
      }
    }
    if(!reserved)break;
  }
  if(squad)squad.set(p,{act:a,row:rows[i]});
  return {act:a,rally:m.rally,tc:a.tc,entered:t,side,row:rows[i],recent,i};
}

export function netStyle(rig,S,t){
  const {m,p}=rig,a=p?.act;
  const block=a?.k==='blk';
  if(!block && a?.k!=='set')return;
  if(!m||!p.on||!FORM[p.key]||m.hold||m.over||p.down>t||a.wait||a.whiff||a.none||
      S.cp||S.solo||S.exchange||S.hold||S.kick||S.nofoot||S.offBall||S.ik?.w>0||
      rig.wince||(m.state!=='pass'&&m.state!=='set'&&m.state!=='toss'))return;
  // Never infer the setter's target or the attacker's intention. Use only
  // the current player's timing and travel. Protect both impact windows.
  if(a.bt!=null&&Math.abs(t-a.bt)<.15 || a.tc!=null&&Math.abs(t-a.tc)<.15)return;
  const jump=p.air || (rig.airA===a && rig.air0);
  const land=jump?jump.t0+2*jump.v/9.8:0;
  const after=block?!!jump:!!a.after;
  if(!block&&!Number.isFinite(a.tc)||block&&!Number.isFinite(a.tj))return;
  const start=block?(after?Math.max(land-.145,(a.bt??0)+.15):Math.max(a.t0,a.tj-.58)):
    after?a.tc+(a.how==='bump'?.225:.15):Math.max(a.t0,a.tc-.82);
  const end=block?(after?land+.123:a.tj-.025):after?a.tc+.425:a.tc-.18;
  if(!(t>start&&t<end&&end-start>.145))return;
  let c=rig.netPhrase;
  if(c?.act!==a){
    // The simulation replaces the set at contact. Its follow-through
    // belongs to the original phrase, even when a late frame skipped impact.
    if(after&&!block){
      if(!c||c.rally!==m.rally||c.act.k!=='set'||Math.abs(c.tc-a.tc)>.075)return;
      c.act=a;
    }else c=rig.netPhrase=choose(rig,a,t,block);
  }
  const [prep,,width,,load,finish]=FORM[p.key];
  const span=end-start,u=(t-start)/span;
  const phase=after?finish:prep;
  const gain=ease((t-c.entered+.006)/.105)*ease((span-.145)/.145);
  const peak=.49+.14*(phase-1);
  const weight=delay=>gain*ease(u/(peak+delay))*ease((1-u)/(1-peak-delay));
  const w=weight(0);
  if(w<.003)return;
  const side=c.side,l=side===1?6:13,r=19-l;
  const mix=ease((u-.20)/.54),early=c.row[1],late=c.row[2],release=c.row[3];
  const curve=i=>after?release[i]:early[i]+(late[i]-early[i])*mix;
  const bend=curve(0)*w*(.6+.4*load),lean=-side*curve(1)*w,yaw=side*curve(2)*w;
  const arm=weight(.087)*(1-Math.max(rig.c?.joined||0,S.ik?.j||0,S.ik?.f||0))*
    (S.guard || S.arms ? .42 : 1);
  const add=S.add??=[];
  add.push([1,.28*bend,.34*lean,.21*yaw],[2,.39*bend,.39*lean,.39*yaw],
    [3,.33*bend,.27*lean,.4*yaw],[4,-.55*bend,-.54*lean,-.42*yaw],
    [l,0,side*arm*curve(3),-side*arm*curve(5)*.32],
    [r,0,-side*arm*curve(4),side*arm*curve(6)*.32],
    [l+1,0,side*arm*curve(5)*(1+width)],[r+1,0,-side*arm*curve(6)*(1+width)]);
  // Guide the outside foot through the existing plant solver, leaving
  // grounded shoes and the jump arc under the original animation's control.
  if(!after&&!p.air&&!S.plant&&!S.courtStep)
    S.plant=[side,.01*curve(7)*weight(-.11),.01*curve(8)*weight(-.11)];
  if(!c.seen&&w>.18){
    c.seen=true;
    c.recent.unshift(c.i);
    c.recent.length=Math.min(3,c.recent.length);
  }
  S.netStyle=c.row.label;
  S.netStyleWeight=w;
}
