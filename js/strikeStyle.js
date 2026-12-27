// One row is one approach through recovery. The simulation can replace the
// provisional attacker object on the set; keep the same row through that handoff.
// All offsets are in degrees, relative to the existing technique and foot locks.
import { FORM } from './ink7.js';

// At the penultimate step, extension and recovery:
//   spine pitch, bank, turn, free shoulder lift, free arm sweep, striking scapula.
// In flight only: striking-side thigh and knee, opposite thigh and knee, turnout.
// No joint targets, ball trajectory, finger shapes or root coordinates are written.
const routes = {
  jump: [
    ['壓住倒數第二步跳發', [10, 4, 3,-7,-10,-3],[-5,-2, 9,12,  4, 5], [ 7, 3,-6, 4, 8, 0],[ 5,12,-8, 4, 2]],
    ['長擺雙臂追拋球',     [ 4,-3, 8,-4,-17,-5],[-7, 4, 2, 6, 13, 2], [ 4,-2, 2, 8,-3,-4],[-2,17, 4,10, 3]],
    ['短跨提肘跳發',       [ 6,-1,-6, 7,  6, 3],[-4,-4,12, 3, -5, 6], [ 8, 5,-9,-3, 3,-4],[ 9, 4,-4, 2, 1]],
    ['前臂指球轉身起跳',   [-2,-4, 4, 9, 13, 1],[ 2, 4, 8,-4, -6, 5], [ 2, 2,-8, 2,14, 2],[ 4, 5,-9,13, 4]],
    ['側肩跨進踏住再跳',   [ 6, 6,-7, 2,  9,-2],[-2,-4, 7,11,  3, 4], [ 7,-3,-5, 4,-9,-3],[ 2,14, 3,14, 2]],
    ['開肩收膝跳發',       [ 3, 1,10, 6, -6,-4],[-8, 3, 4, 1, 10, 3], [ 3, 4,-7,10, 4,-1],[-7,15,-6,16, 1]]
  ],
  float: [
    ['平肩推送飄球',       [ 3,-2, 4, 4, 10, 1],[-3, 1,-2, 6,  2, 3], [ 4, 1, 0, 0, 4, 1]],
    ['短引肘停肩飄球',     [-1, 3, 8, 2,  4, 4],[ 2,-1, 4,-3, -6, 2], [-3,-1,-4, 5, 5, 2]],
    ['挺身展臂飄球',       [ 5, 0,-4,-3, -7,-2],[-6, 3, 7,10,  6, 4], [ 3,-4, 3, 7,-5,-1]],
    ['側身收前肩飄球',     [ 1, 5, 5, 7,  2, 0],[-2,-2, 8,-5, -7, 5], [ 6, 0,-7, 2,-8,-2]],
    ['肩線回正送飄球',     [ 3,-4,10, 8, -4,-1],[ 0, 2,-4, 4, 11, 2], [ 3,-2, 4,-3, 5, 3]],
    ['先沉後提迎高點',     [ 8, 1,-2,-5,  4,-2],[-4,-4, 5, 8,  0, 5], [ 6, 4,-5, 6, 3,-4]]
  ],
  wing: [
    ['斜跨切入反肩展臂',   [ 6,-6,-9, 5, 11, 0],[-4, 4,12, 8, -3, 4], [ 9,-2,-8,-3, 6,-2],[ 5,10,-9, 4, 2]],
    ['邊線沉肩大擺臂',     [ 9, 4, 2,-6,-15,-5],[-6,-2, 6,11, 12, 4], [ 5, 5,-6, 7, 8,-3],[ 6,13, 1,14, 4]],
    ['開胸後拉前臂領跳',   [-3, 1, 8, 8,  3, 3],[-2,-5, 3, 3, 14, 2], [ 8, 3,-9, 0,-7,-4],[-5,13,-8, 5, 1]],
    ['收肘急停再伸展',     [ 8,-2, 5, 0,  6,-2],[-7, 2, 0, 7, -8, 6], [ 3, 1, 5, 5,16, 1],[ 3, 4,-6,16, 2]],
    ['外肩先進空中轉正',   [ 3, 5,11, 6, -8, 4],[ 2,-4,-5,10,  9, 1], [ 6,-3, 1, 8,-4,-2],[ 8, 7,-3, 2, 4]],
    ['高點引肩雙腿後收',   [ 5,-4,-3,-3, -9, 1],[-8, 2,10, 4,  7, 5], [ 9,-4,-7, 2, 2, 0],[ 3,14, 5,17, 1]]
  ],
  pipe: [
    ['長步前衝後排起跳',   [10, 2, 3,-4, -8,-3],[-3,-2, 7,12, 10, 4], [ 7, 2,-5, 0, 8,-2],[ 8,12,-8, 6, 3]],
    ['低肩雙擺後排進攻',   [ 7,-4, 5,-6,-16,-4],[-6, 3,-3, 6, 12, 2], [ 9,-1,-3, 7, 5, 1],[ 5,15, 5,15, 2]],
    ['斜向跨進收膝騰空',   [ 4, 5,-8, 5,  4, 3],[-3,-4,10, 8, -5, 6], [ 6, 4,-9, 4, 6,-4],[-8,13,-4,11, 4]],
    ['追長球前伸穩身',     [ 8, 1,-4, 7, 15,-1],[ 1, 4, 5, 2,  2, 3], [ 3,-4,-4, 9,-9,-2],[ 4, 5,-9,14, 1]],
    ['跨步轉肩空中換腿',   [ 2,-3,10, 4, -9,-2],[-5, 4, 4, 7,  4, 5], [ 5, 2,-8,-3,11, 2],[-6, 6, 7,14, 3]],
    ['收步高肘轉體起跳',   [ 6, 4, 5, 3,  7, 1],[-7,-3,11,-2, -5, 6], [10,-2,-8, 6, 5,-4],[ 6, 7,-5, 5, 2]]
  ],
  quick: [
    ['小擺臂直上快攻',     [ 6, 0, 3,-3, -5,-3],[-2, 1, 5, 8,  4, 5], [ 4,-2,-3, 2, 4,-1],[ 1, 8, 2, 7, 1]],
    ['短跨內肩貼近快攻',   [ 4,-5,-6, 3,  7, 1],[-4, 3, 9, 3, -4, 4], [ 7,-3,-8, 4,10,-2],[ 6,10,-7, 2, 4]],
    ['收肩低身快速蹬伸',   [ 9, 2, 5,-4, -9,-4],[-6,-1, 2,10,  6, 5], [ 4, 4,-4,-1, 3,-3],[-3,13,-2,12, 2]],
    ['遠肩引路變向快攻',   [ 3, 6, 8, 8,  1, 2],[ 1,-4,-4, 2, 12, 4], [ 4, 2, 5, 9,-7, 0],[-7, 5, 3,11, 3]],
    ['提前抬肘短步起跳',   [ 1,-3, 6, 2,  8, 6],[-3, 3, 9, 6, -6, 3], [ 8, 1,-7,-3, 6,-4],[ 4, 4,-5,12, 1]],
    ['前臂帶身直上併腿',   [ 5, 4,-2, 5, 13, 0],[-4, 0, 4, 9,  2, 4], [ 6,-3,-6, 5,-8, 1],[ 2,13, 2,13, 1]]
  ],
  slide: [
    ['沿網交叉步抬膝',     [ 4,-6, 8, 1, -6, 0],[-2, 4, 5, 9,  8, 4], [ 6, 2,-9, 4, 2,-2],[-9,12, 6, 7, 4]],
    ['背飛展臂留後腿',     [ 6, 5,-4, 6, 10,-3],[-4,-4, 9, 2, -4, 5], [ 4, 3,-6, 7,11,-1],[-3, 6, 9,14, 3]],
    ['背飛先收肘再轉正',   [ 7,-2,10,-4, -8, 1],[ 2, 3,-3,10,  4, 4], [ 6,-4, 5, 2, 7,-2],[-5,15, 4,13, 1]],
    ['單腳蹬起側肩領跳',   [ 2, 6, 6, 8,  4, 4],[-5,-2, 4, 4, 12, 2], [ 8, 4,-8,-3, 5, 1],[-9, 5, 5, 5, 2]],
    ['追背舉加長末步',     [ 9, 0,-6, 2,-12,-2],[-3, 5, 7, 6,  6, 5], [ 3,-4,-4, 6,-4,-3],[-4,10, 8, 4, 3]],
    ['碎步切出折腿背飛',   [ 5,-5, 4, 7,  7, 1],[-6, 1,11, 0, -5, 4], [ 8, 2,-7, 5, 8,-2],[-7,14, 3,17, 2]]
  ]
};
export const strikeNames=Object.fromEntries(Object.entries(routes).flatMap(([key,rows])=>
  rows.map(([name],i)=>['strike:'+key+':'+i,name])));

function smooth(x) {
  x=Math.max(0,Math.min(1,x));
  return x*x*(3-2*x);
}

function family(a) {
  if(a.k==='serve') return a.style==='jump'?'jump':'float';
  return a.how==='slide'?'slide':a.opt==='Q'?'quick':a.opt==='P'?'pipe':'wing';
}

// Only observe the visible approach. A pass initially sends multiple runners;
// the selected runner should not telegraph the set, tip or target direction.
function choose(rig,a,t,form) {
  const {p,m}=rig, key=family(a), rows=routes[key], side=p.d.lefty?1:-1;
  const across=Math.max(-1,Math.min(1,-(p.s??1)*(p.vx??0)*side/3.5));
  const book=rig.strikeBook, past=book.lastByKey[key]??=[];
  const seed=(m.opt?.seed||0)+Math.round(100*form[0]+17*form[1]+140*form[2]);
  const cursor=Math.abs(seed+book.count*5)%rows.length;
  let best=-Infinity,index=0;
  for(let j=0;j<rows.length;j++) {
    const i=(j+cursor)%rows.length, [,plant,rise]=rows[i];
    const preference=(form[4]-1)*plant[0]*.17+form[2]*rise[4]*.16+form[1]*rise[2]*.004;
    const lane=across*plant[1]*.11+Math.min(1,Math.abs(p.vz??0)/5)*plant[0]*.045;
    const age=past.indexOf(i);
    const score=preference+lane-j*.095-(age===-1?0:(6-age)*1.55);
    if(score>best){best=score;index=i}
  }
  const id='strike:'+key+':'+index;
  return {act:a,key,index,id,name:strikeNames[id],side,across,enter:t,rally:m.rally,
    start:a.k==='serve'?a.rel+.068:Math.max(a.start,a.tj-.68),plant:a.tj};
}

export function strikeStyle(rig,S,t) {
  const {p,m}=rig, a=p.act, k=a.k, form=FORM[p.key];
  if(!rig.strikeBook || rig.strikeBook.match!==m || t<rig.strikeBook.last) {
    rig.strikeBook={match:m,last:t,count:0,lastByKey:{}};
    rig.strikeMotion=null;
  }
  rig.strikeBook.last=t;
  if(!form || !p.on || !m || m.over || (k!=='serve' && k!=='hit') ||
     !['toss','pass','set'].includes(m.state) || a.none || a.whiff || a.wait) {
    rig.strikeMotion=null;
    return;
  }
  if(m.hold || S.kick || S.hold || S.exchange || S.cp || S.solo || S.nofoot ||
     S.ik?.w>0 || p.down>t || rig.wince || rig.airA && rig.airA.k!==k ||
     k==='hit' && !a.run && !p.air || !Number.isFinite(a.tc))return;
  const d=t-a.tc;
  // swing() may move contact up by .055 s. Leave room for that advance,
  // the retimed strike and the complete follow-through of the hand solver.
  if(d>=-.17 && d<=.129 || rig.sw && Math.abs(rig.sw.d)<.122)return;
  const after=d>0;
  if(after && !a.done && !(a.decoy && p.air))return;
  const start=k==='serve'?a.rel+.068:Math.max(a.start,a.tj-.68);
  if(!(t>start) || after && d>=.438)return;
  let motion=rig.strikeMotion;
  if(motion?.act!==a || motion.rally!==m.rally) {
    // sim.planApproach and sim.set preserve the same visual draw token.
    if(k==='hit' && motion?.act.k==='hit' && motion.rally===m.rally &&
       a.fl!=null && motion.act.fl===a.fl)motion.act=a;
    else motion=rig.strikeMotion=choose(rig,a,t,form);
  }
  const {side,across,key,index,enter}=motion;
  const [,plant,rise,release,legs]=routes[key][index];
  const [pace,,width,heel,load,finish]=form;
  const standing=key==='float';
  const end=a.tc-.17;
  const age=t-motion.start;
  const span=end-motion.start;
  // Let the torso change direction ahead of the arms. Do not stretch the
  // press or the arc of the jump to make room for a drawing.
  const apex=standing?motion.start+span*.5:motion.plant-.075;
  const shift=t-apex+(pace-1)*.19;
  const trunk=smooth((shift+.136)/.245);
  const arm=smooth((shift+.08)/.25);
  const gain=after ? smooth((d-.129)/(.112*finish))*smooth((.438-d)/.152) :
    smooth(age/.147)*smooth((end-t)/.146)*smooth((span-.055)/.16);
  const w=gain*smooth((t-enter+.01)/.111);
  if(!(w>.001))return;
  if(!motion.used && w>.18) {
    const book=rig.strikeBook, recent=book.lastByKey[key];
    recent.unshift(index);
    if(recent.length>5)recent.pop();
    book.count++;motion.used=true;
  }
  // Only a confirmed touch may reveal the line, and only after the wrist
  // has left the ball. An airborne decoy checks its arm and regains balance.
  const decoy=after && a.decoy && !a.done;
  const soft=after && a.done && a.tip && k==='hit';
  const turn=after && a.done ? Math.max(-1,Math.min(1,(a.dirYaw||0)*side*2.2)) : 0;
  const depth=decoy ? .45 : soft ? .52 : 1;
  const channel=(i,f=trunk)=>after?release[i]:plant[i]+(rise[i]-plant[i])*f;
  const pitch=w*depth*channel(0)*(.72+.22*load);
  const bank=w*side*(depth*channel(1)+1.9*across);
  const twist=w*side*(depth*channel(2)+5*turn);
  const free=w*(channel(3,arm)+(decoy?6:soft?3:0));
  const sweep=w*side*(channel(4,arm)*(1+width)+(soft?-6:0));
  const scapula=w*side*depth*channel(5,arm);
  const lead=side===1?6:13, off=19-lead;
  const add=S.add??=[];
  add.push([1,.31*pitch,.29*bank,.18*twist],[2,.38*pitch,.37*bank,.39*twist],
    [3,.31*pitch,.34*bank,.43*twist],[4,-.52*pitch,-.58*bank,-.5*twist],
    [lead,0,scapula,-.27*twist],[off,0,-side*free,.34*sweep],
    [off+1,0,-side*w*(3+2*across),.66*sweep]);
  if(p.air && legs) {
    const u=(t-p.air.t0)/(2*p.air.v/9.8);
    const airborne=w*smooth((u-.02)/.135)*smooth((.91-u)/.16);
    if(airborne>.001) {
      const leadLeg=side===1?20:24, other=44-leadLeg;
      const h=airborne*(after ? .55 : 1);
      const scissor=after ? -.62 : 1;
      // Ease the legs back under the hips before the landing solver.
      const spread=h*side*legs[4];
      add.push([leadLeg,h*scissor*legs[0],spread],[leadLeg+1,h*legs[1]],
        [other,h*scissor*legs[2],-spread],[other+1,h*legs[3]*(1+heel*.012)]);
    }
  }
  S.strikeStyle={id:motion.id,name:motion.name};
  S.strikeStyleWeight=w;
}
