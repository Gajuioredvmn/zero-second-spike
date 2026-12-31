import { kin } from './config.js';
// Each entry follows the player's court habits in remarks.js and arts.js.
// Local +X is her left. Wrists and feet are measured outward from each side.
// Values in the movement drawings below use cm for distances, degrees for
// posture and radians for wrist angles. Actual planted feet belong to IK.
function beat(t,centre,width) {
  const v=Math.max(0,1-Math.abs(t-centre)/width);
  return v*v*(3-2*v);
}
const limit=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));

// Keep the original target available at the edge of a player's reach.
// A sideways cue can turn a nearly extended arm without stretching it.
function hand(h,out,up,reach,wrist,palm) {
  const x=h[0],y=h[1],z=h[2];
  const d2=out*out+up*up+reach*reach;
  const scale=d2>64 ? .08/Math.sqrt(d2) : .01;
  const sy=y+scale*up;
  const tuck=limit((.21-z)/.04,0,1)*limit((sy+.36)/.09,0,1);
  const sx=Math.max(Math.min(x,-.093+.129*tuck),x+scale*out);
  // When the elbow tucks in, do not draw the wrist back into the jersey.
  // Low swings beside the hip and hands wide of the ribs can travel behind.
  const clear=.178*limit((.108-sx)/.08,0,1)*limit((sy+.36)/.09,0,1);
  const sz=Math.max(Math.min(clear,z),z+scale*reach);
  const r2=Math.max(.454*.454,x*x+y*y+z*z);
  const norm2=sx*sx+sy*sy+sz*sz;
  const k=norm2>r2 ? Math.sqrt(r2/norm2) : 1;
  h[0]=sx*k;
  h[1]=sy*k;
  h[2]=sz*k;
  h[3]+=limit(wrist,-.26,.26);
  h[4]+=limit(palm,-.26,.26);
}
function body(b,drop,pitch,roll,twist,shift,nod,ahead,look) {
  b[0]+=.01*drop; b[1]+=pitch; b[2]+=roll; b[3]+=twist;
  b[4]+=.01*shift; b[5]+=nod; b[6]+=.01*ahead; b[7]+=look;
}
function step(f,out,forward,yaw,lift) {
  f[0]+=.01*out; f[1]+=.01*forward; f[2]+=yaw;
  if(f[3]>0) f[3]=Math.max(.008,f[3]+.01*lift);
}

// The two foot corrections describe landing sites. They stay constant
// while the arms, gaze and centre of gravity move through the drawing.
const style=(habit,stance,move)=>({habit,stance,move});
const attack=s=>s==='offer'||s==='build'||s==='recover';
const wall=s=>s==='close'||s==='shade';
const tight=s=>s==='seam'||s==='save'||s==='cover';
const low=s=>tight(s)||s==='take'||s==='floor'||s==='read';

export function personalize(key,situation,u,sample) {
  const a=COURT_STYLE[key];
  if(!a)return sample;
  const f=a.stance,l=sample.lead,r=sample.trail;
  step(l,f[0],f[1],f[2],f[3]);
  step(r,f[4],f[5],f[6],f[7]);
  a.move(situation,u,sample.near,sample.far,sample.body,sample.side,l,r);
  return sample;
}
export const COURT_STYLE = {
  // 港灣颶風
  ace: style('腳踩得寬，肩膀先壓過去，伸手要球時另一肘往後拉。',
    [2.4,1.8,3,.4, 1.8,-1.7,2,.1], (s,t,n,f,b)=>{
      const go=attack(s), load=beat(t,.24,.39), drive=beat(t,.57,.45);
      body(b,3*load,5*load+drive,-3*drive,-6*load+8*drive,3.4*drive,
        -3*load,2.5*drive,4*load-5*drive);
      hand(n,2*drive,go?7*drive:-3*load,6*drive-2*load,.23*drive,-.14*load);
      hand(f,2*load,-3*drive,low(s)?3*load:-7*drive,-.18*drive,.12*drive);
    }),

  setter: style('先偏頭看空檔，一手給起跑訊號，另一手留在身前。',
    [-.9,2.1,-2,.2, -.6,-1.4,1,0], (s,t,n,f,b)=>{
      const scan=beat(t,.22,.31), point=beat(t,.48,.28), gather=beat(t,.73,.32);
      body(b,-1.6*scan+gather,-3*scan,1.5*point,5*point-3*gather,-1.7*scan+gather,
        -2*scan+3*gather,1.2*gather,9*scan-4*point);
      hand(n,5*point-2*gather,(low(s)?-3:5)*point,3*point,.16*point,.2*gather);
      hand(f,-2*point,2*scan+5*gather,3*scan+2*gather,.23*gather,.16*scan);
    }),

  quick: style('腳下輕點兩拍，蹬起前雙臂短短地向後帶。',
    [1.1,1.5,1,1.1, .9,-.8,1,.9], (s,t,n,f,b)=>{
      const first=beat(t,.19,.22), up=beat(t,.41,.23), second=beat(t,.65,.28);
      const pull=attack(s)?-6:3;
      body(b,2.5*first-1.9*up+2.8*second,3*first+4*second,-2*first+2*second,
        3*first-3*second,2.3*(first-second),-2*up,1.8*second,2*up);
      hand(n,3*up,-3*first+4*up,pull*second,-.15*second,.1*up);
      hand(f,-first+2*second,4*up-3*second,pull*first+2*up,-.15*first,.16*second);
    }),

  lefty: style('習慣左腳錯開，轉開左肩，左腕畫弧後才回正。',
    [.4,0,0,0, .4,0,0,0], (s,t,n,f,b,side,l,r)=>{
      const left=side>0, draw=beat(t,.34,.43), arc=beat(t,.66,.43);
      const sign=left?1:-1;
      step(left?l:r,1.5,-2.6,4,.2);
      step(left?r:l,-.7,1.9,-2,.3);
      body(b,1.5*arc,2*arc,-3*sign*draw,sign*(9*draw-4*arc),sign*(2*draw-arc),
        -2*arc,arc,sign*(-6*draw+3*arc));
      hand(left?n:f,6*draw,4*arc,low(s)?4*arc:5*arc-4*draw,.22*arc,-.22*draw);
      hand(left?f:n,-2*draw,2*draw-3*arc,4*draw,.13*draw,.12*arc);
    }),

  elegant: style('重心順著隊友移動，一手輕讓，另一手畫低弧接應。',
    [-.7,-1.8,4,.3, -.9,1.6,2,.5], (s,t,n,f,b)=>{
      const give=beat(t,.30,.47), follow=beat(t,.66,.51);
      body(b,-1.3*give+1.9*follow,-2*give+2*follow,3*give-3*follow,
        -6*give+5*follow,-3*give+3*follow,-2*give,1.4*follow,4*give-2*follow);
      hand(n,3*give,-3*give+3*follow,-4.5*give+3*follow,-.17*give,.14*follow);
      hand(f,5*give-2*follow,-3*give,5.5*follow,wall(s)?.19*follow:-.12*give,.21*follow);
    }),

  tower: style('先站穩看對手的手，屈膝晚，兩掌沿著身前直上。',
    [1.7,-.5,2,-.4, 1.7,.6,2,-.4], (s,t,n,f,b)=>{
      const watch=beat(t,.29,.48), bend=beat(t,.56,.29), raise=beat(t,.74,.34);
      const y=wall(s)?7:low(s)?2:4;
      body(b,-1.8*watch+3*bend,-2.8*watch+2*bend,-bend,2*watch,1.3*bend,
        -4*watch,1.6*bend,3*watch);
      hand(n,-2*watch,y*raise-2*watch,3*raise,.22*raise,-.12*watch);
      hand(f,-2*watch,y*raise-2*watch,2*raise,.22*raise,-.12*watch);
    }),

  libero: style('小碎步沉得很低，先伸一手救短球，另一手向外提醒。',
    [2.5,2.2,4,.7, 1.7,-1.1,3,.4], (s,t,n,f,b)=>{
      const dip=beat(t,.31,.50), reach=beat(t,.58,.45), point=beat(t,.26,.33);
      body(b,2*dip+2.2*reach,4*dip+3*reach,-4*reach,5*reach,3.6*reach,
        -3*dip-2*reach,2.2*dip+reach,-3*reach);
      hand(n,-2*reach,-4*dip,6*reach,-.13*dip,.18*reach);
      hand(f,(tight(s)?3:6)*point,3.5*point-3.8*reach,3.2*reach,.13*point,.16*reach);
    }),

  xia: style('錯步看邊線，手先貼低觀察，確認方向才打開掌心。',
    [1.7,-2.2,4,.2, -.8,2.7,-1,.2], (s,t,n,f,b)=>{
      const edge=beat(t,.27,.37), show=beat(t,.70,.35);
      body(b,2*edge-show,3*edge,-2*edge+show,5*edge-4*show,2*edge-1.4*show,
        2*edge-2*show,show,6*edge-2*show);
      hand(n,-2*edge+4*show,-4*edge+(low(s)?1.5:5)*show,3*show,.22*show,.21*show);
      hand(f,2*edge,-3*edge,2*edge-3*show,-.14*edge,.14*show);
    }),

  han: style('站得方正，肘先收住，外掌一下推出截斷路線。',
    [2.2,.3,.8,-.3, 1.9,-.4,.8,-.4], (s,t,n,f,b)=>{
      const pin=beat(t,.32,.43), stop=beat(t,.63,.29);
      body(b,2.2*pin,2*pin,-2*stop,-4*pin+5*stop,2.6*stop,2*stop,1.7*stop,-3*stop);
      hand(n,-3*pin+4*stop,wall(s)?5*stop:-2*pin,-3*pin+4*stop,.25*stop,-.17*stop);
      hand(f,-2*pin,2*stop,-4*pin+2*stop,.15*stop,.1*pin);
    }),

  tang: style('先朝外側晃肩，再收腕換腳，留到最後才亮掌。',
    [1.2,-1.7,2,.6, .5,1.7,3,.9], (s,t,n,f,b)=>{
      const fake=beat(t,.29,.32), switchTo=beat(t,.56,.31), open=beat(t,.73,.29);
      const feint=attack(s)?fake:.48*fake;
      body(b,2*fake+switchTo,2*switchTo,-4*feint+3*switchTo,8*feint-5*switchTo,
        3*fake-2.5*switchTo,2*feint-open,1.6*open,-5*feint+2*open);
      hand(n,4*feint,4*feint-3*switchTo,3*feint-4*switchTo,-.23*switchTo,.16*feint);
      hand(f,3*open,-3*fake+4*open,4*open,.21*open,.19*open);
    }),

  // 鐵壁鋼構
  i_goggle: style('先踩住前腳，視線從前排掃到後排，兩手一高一低招呼。',
    [-1.1,2.6,-1,-.1, .9,-2,3,.2], (s,t,n,f,b)=>{
      const front=beat(t,.24,.34), rear=beat(t,.55,.33), call=beat(t,.72,.35);
      body(b,1.8*front-rear,2*front-2*call,-2*front+2*rear,4*front-6*rear,
        2*front-rear,2*front-3*rear,1.5*front,7*front-8*rear);
      hand(n,-2*front,3*front-3*rear,4*front-2*call,-.16*rear,.17*front);
      hand(f,3*call,(low(s)?2:5.5)*call,-2*rear+4*call,.23*call,.18*call);
    }),

  i_cannon: style('踩下去先扛住重心，挺肩跟進，後手順勢往前招呼。',
    [2,2.4,2,.5, 2,-2.2,5,.3], (s,t,n,f,b)=>{
      const bear=beat(t,.35,.49), carry=beat(t,.55,.36), sweep=beat(t,.73,.32);
      body(b,3.9*bear-1.6*sweep,5*bear-2*sweep,3*bear-4*carry,
        -6*bear+7*carry,-2*bear+3*carry,-3*bear,2.6*carry,3*bear-4*carry);
      hand(n,3*bear,-3*bear+3*carry,5*carry,.18*carry,-.12*bear);
      hand(f,(tight(s)?2:5)*bear,5*sweep,-4*bear+5*sweep,.24*sweep,.18*sweep);
    }),

  i_wall: style('寬站盯住網縫，雙掌先分開探路，再一齊往中間封。',
    [2.7,.6,3,.1, 2.1,.6,3,.1], (s,t,n,f,b)=>{
      const wide=beat(t,.30,.38), seal=beat(t,.64,.41);
      const height=wall(s)?5:low(s)?-2:2;
      body(b,2.5*wide,2.5*wide+seal,-1.5*wide,2*wide-2*seal,
        1.6*wide,-3*wide+seal,2.6*seal,4*wide-3*seal);
      hand(n,5.5*wide-3*seal,height*seal,4*seal,.23*seal,-.16*seal);
      hand(f,5.5*wide-3*seal,height*seal,4*seal,.23*seal,-.16*seal);
    }),

  i_violet: style('先讓出隊友身旁的空間，屈膝送臂，在她身後護球。',
    [.2,-2.1,3,0, 2,.7,3,.3], (s,t,n,f,b)=>{
      const wait=beat(t,.30,.44), assist=beat(t,.65,.49);
      body(b,3*assist,3*assist,2*wait-1.5*assist,-5*wait+3*assist,
        -2.6*wait+1.7*assist,2*wait-assist,-1.2*wait+2*assist,6*wait);
      hand(n,-3*wait,-3*wait,-5*wait+3*assist,-.16*wait,.2*assist);
      hand(f,-2*assist,(low(s)?-3:3)*assist,5*assist,.18*assist,.22*assist);
    }),

  i_wave: style('重心輕快地從後腳換到前腳，展開遠手邀隊友跟上。',
    [-.6,2,1,.6, 1.3,-2,3,.8], (s,t,n,f,b)=>{
      const back=beat(t,.28,.34), invite=beat(t,.46,.36), inStep=beat(t,.71,.35);
      body(b,1.8*back-2*invite+1.8*inStep,3*inStep,3*back-2*inStep,
        -6*back+5*inStep,-2.4*back+2*inStep,2*inStep,1.7*inStep,-6*invite);
      hand(n,2*inStep,-3*back+3*inStep,4*inStep,.14*inStep,.15*invite);
      hand(f,(tight(s)?3:6)*invite,4*invite,-2*invite+5*inStep,.19*invite,.21*inStep);
    }),

  i_giant: style('抬頭跟高球，先舉靠球那隻手，肩膀再慢慢轉正。',
    [.5,-.8,1,-.3, 1.1,1.6,1,-.2], (s,t,n,f,b)=>{
      const high=beat(t,.34,.47), lift=beat(t,.46,.38), face=beat(t,.72,.36);
      const y=low(s)?3:7;
      body(b,-2.6*high+1.2*face,-3*high,1.5*high,-5*high+3*face,-1.4*high+face,
        -5*high,face,6*high-2*face);
      hand(n,1.4*lift,y*lift,2*face,.23*lift,-.09*lift);
      hand(f,-1.5*face,y*.85*face,2*face,.19*face,.11*face);
    }),

  i_libero: style('先縮肩讓人，後腳撐住，貼低重心再伸手追。',
    [-1.5,2.7,-1,.5, 2,-1.6,4,-.1], (s,t,n,f,b)=>{
      const small=beat(t,.26,.34), chase=beat(t,.62,.46);
      body(b,1.5*small+3.3*chase,3*small+5*chase,3*small-4*chase,
        -6*small+5*chase,-2.4*small+3.8*chase,2*small-3*chase,2.9*chase,4*small);
      hand(n,-3*small,-4*chase,-4*small+6*chase,-.15*chase,.18*chase);
      hand(f,-3*small+(tight(s)?2:4)*chase,-3*chase,-4*small+2*chase,-.21*small,.2*chase);
    }),

  // 閃電宅配
  b_shadow: style('眼神先越過肩膀，手收到身前，最後才向側邊送腕。',
    [-1.6,1.4,-1,.2, -.5,-1.7,1,.2], (s,t,n,f,b)=>{
      const see=beat(t,.22,.37), hide=beat(t,.40,.39), flash=beat(t,.73,.27);
      body(b,1.4*hide,2*flash,1.5*hide-2*flash,3*hide-5*flash,
        -1.4*hide+2*flash,-2*see,1.2*flash,9*see-2*hide);
      hand(n,-2.5*hide+5*flash,(attack(s)?4:1.5)*flash,-3*hide+3*flash,.24*flash,.14*flash);
      hand(f,-2*hide,-2*hide+3*flash,-3*hide,.13*flash,.18*hide);
    }),

  b_wave: style('以外腳帶著身體側移，肩膀跟上，手腕順著來球畫緩弧。',
    [2.1,.2,4,.2, -.7,-.5,2,.4], (s,t,n,f,b)=>{
      const glide=beat(t,.35,.54), sweep=beat(t,.58,.46), curl=beat(t,.76,.38);
      body(b,1.5*glide-1.5*curl,2*glide-2*curl,-3*glide+2*curl,6*sweep-4*curl,
        3.4*glide-1.8*curl,-2*sweep,1.3*sweep,-4*sweep);
      hand(n,6*sweep-2*curl,-3*glide+3*curl,3*curl,-.16*glide,.22*curl);
      hand(f,-1.5*glide,(low(s)?-3:3)*sweep,5*sweep,.15*curl,.17*sweep);
    }),

  b_spark: style('兩次短促的沉膝各配一手擺動，搶拍時肩膀往前送。',
    [1.1,2.3,1,1, 1.5,-.4,2,.7], (s,t,n,f,b)=>{
      const first=beat(t,.22,.24), second=beat(t,.51,.25), burst=beat(t,.71,.30);
      body(b,3.2*first+3*second-1.4*burst,4*first+3*burst,3*first-3*second,
        -5*first+6*second,-2.2*first+2.4*second,2*first-2*second,2.7*burst,3*first-2*second);
      hand(n,2*burst,-4*first+4*second,(attack(s)?-5:3)*first+3*burst,.21*second,-.17*first);
      hand(f,2*second,4*first-4*second,3*first-5*second,.2*first,-.18*second);
    }),

  b_violet: style('前後錯步等球，肘停在身旁，抓到時機才轉肩伸臂。',
    [-.8,2.7,-1,0, .5,-2.7,3,-.2], (s,t,n,f,b)=>{
      const wait=beat(t,.33,.58), turn=beat(t,.68,.28);
      body(b,-1.6*wait+2*turn,-2*wait+3*turn,2*wait-3*turn,-6*wait+8*turn,
        -2*wait+2.2*turn,-2*wait,1.9*turn,5*wait-5*turn);
      hand(n,-2*wait+2*turn,3*wait,-2*wait+6.4*turn,.23*turn,-.18*turn);
      hand(f,-2*wait,2*wait-2*turn,(low(s)?3:-4)*turn,.14*wait,.12*turn);
    }),

  b_cannon: style('抬胸招呼隊友，掌心往外亮一下，接著沉肩跟上。',
    [1.9,1.6,3,.5, 1.2,-1,1,.8], (s,t,n,f,b)=>{
      const call=beat(t,.26,.35), show=beat(t,.42,.35), down=beat(t,.68,.38);
      body(b,-2.2*call+3*down,-4*call+4*down,-2*call+down,5*show-4*down,
        2.3*show-down,-4*call+3*down,2.3*down,-4*show);
      hand(n,4*show,(low(s)?3:6)*show-3*down,3*show,.22*show,.24*show);
      hand(f,2*call,-3*down,-2*call+4*down,-.21*down,.12*show);
    }),

  b_wall: style('橫移先送外肩，外手示意防區，內手稍後跟進封縫。',
    [2.8,.5,4,.6, -.5,.2,-1,.4], (s,t,n,f,b)=>{
      const slide=beat(t,.30,.39), fence=beat(t,.52,.37), join=beat(t,.72,.31);
      body(b,2.7*slide,2.4*slide,-4*slide+2*join,-5*slide+4*join,3.8*slide-join,
        -2*slide,1.4*join,5*slide-3*join);
      hand(n,6*fence,(wall(s)?5:2)*join,3*slide,.18*fence,-.11*join);
      hand(f,3*join,4*join,-3*slide+4*join,.22*join,.15*slide);
    }),

  b_libero: style('低身追球時兩手一前一後，轉頭確認同伴，再把另一手送上。',
    [1.8,2.2,2,.9, 1,-1.9,2,.9], (s,t,n,f,b)=>{
      const chase=beat(t,.26,.37), check=beat(t,.49,.31), take=beat(t,.67,.34);
      body(b,3*chase+2*take,4*chase+2*take,-3*chase+3*take,5*chase-5*take,
        2.5*chase-2.2*take,-3*check,2*chase+1.6*take,-7*check+3*take);
      hand(n,2.2*check,-3*chase,5*chase-2*take,-.14*chase,.17*take);
      hand(f,3*check,(tight(s)?1:4)*check-3*take,-4*chase+5*take,.2*check,.15*take);
    }),

  // 王座電機
  c_shadow: style('重心居中，兩腕靠近藏住方向，最後反向轉肩分手。',
    [-1,1.1,-2,.1, -1,-.8,1,.1], (s,t,n,f,b)=>{
      const hide=beat(t,.33,.53), sell=beat(t,.56,.31), turn=beat(t,.74,.30);
      body(b,1.5*hide-1.3*turn,-2*hide,1.5*sell-1.5*turn,5*sell-7*turn,
        sell-1.5*turn,-1.6*hide,1.2*turn,4*hide-4*sell);
      hand(n,-3*hide+3.5*turn,2*hide,3*sell-3*turn,.18*hide,.19*turn);
      hand(f,-3*hide+4.5*turn,(attack(s)?6:2)*turn,-3*sell+4*turn,.24*turn,-.14*sell);
    }),

  c_queen: style('站直先看全場，單掌穩穩指出方向，視線先於肩膀轉回。',
    [2.1,.9,4,-.2, 1.4,-1.8,3,-.1], (s,t,n,f,b)=>{
      const up=beat(t,.24,.45), direct=beat(t,.47,.53), back=beat(t,.71,.34);
      body(b,-2.8*up+2*back,-3.6*up+2*back,-2.2*direct,6*direct-2*back,
        2.4*direct,-4*up+2*back,1.8*back,7*up-5*direct);
      hand(n,5*direct,(low(s)?1.5:5)*direct,3*direct,.25*direct,-.18*direct);
      hand(f,-1.5*up,-3*direct,-4*direct+2*back,-.15*direct,.14*back);
    }),

  c_giant: style('先鬆肩讓手垂下，膝蓋慢慢彎，靠近網口才雙臂上托。',
    [1.6,-1.1,3,-.5, 2.2,-.4,3,-.4], (s,t,n,f,b)=>{
      const loose=beat(t,.29,.49), sink=beat(t,.53,.47), up=beat(t,.74,wall(s)?.25:.39);
      const height=wall(s)?7:low(s)?1:4;
      body(b,2.9*sink-2*up,3*sink-3*up,2*loose-1.2*up,-2*loose+2*up,
        -2.1*loose+1.5*up,-3*up,1.5*up,2.2*loose);
      hand(n,2*loose,-4*loose+height*up,-2*loose+3*up,-.17*loose+.23*up,.18*sink);
      hand(f,3*loose,-5*loose+height*up,-3*loose+3*up,-.17*loose+.23*up,.18*sink);
    }),

  c_goggle: style('先低頭看落點，近腳對準方向，再抬眼用手比出球路。',
    [.8,2.4,-1,.2, -.1,-2,4,.2], (s,t,n,f,b)=>{
      const mark=beat(t,.27,.34), read=beat(t,.48,.40), trace=beat(t,.68,.36);
      body(b,1.7*mark-read,3*mark-2*read,-2*mark+trace,4*mark+3*trace,
        2.4*mark-trace,5*mark-4*read,1.6*mark,-3*mark+4*read);
      hand(n,-2*mark+4*trace,-4*mark+(low(s)?1.5:4)*trace,3.5*read,.23*trace,.16*read);
      hand(f,-1.5*read,2.3*read,-3*mark+2*trace,.12*read,.2*trace);
    }),

  c_violet: style('先咬住低重心，肩臂斜收，回正時短促地再壓一次。',
    [2.4,1.3,2,.1, 1.5,-2.2,4,.3], (s,t,n,f,b)=>{
      const brace=beat(t,.32,.53), cross=beat(t,.51,.31), reset=beat(t,.75,.25);
      body(b,3.5*brace+2*reset,4*brace+2*reset,-3*cross,7*cross-4*reset,
        3.2*cross-1.4*reset,2.3*reset,1.8*brace+1.4*reset,-5*cross);
      hand(n,-3*cross,3*brace-3*reset,4.6*cross-2*reset,.18*brace,-.2*cross);
      hand(f,3*brace-2*reset,-3*brace+2*reset,(low(s)?2:-5)*cross+3*reset,-.16*brace,.16*reset);
    }),

  c_spark: style('先歪肩看一邊，掌心探一下，腳下隨即換邊補位。',
    [-.5,-.7,2,.7, 1.6,1.2,4,.5], (s,t,n,f,b)=>{
      const guess=beat(t,.24,.30), touch=beat(t,.43,.28), cover=beat(t,.67,.34);
      body(b,1.6*guess+2.6*cover,2*cover,4*guess-3*cover,-5*guess+5*cover,
        -3*guess+3*cover,-2*touch,1.5*cover,-6*guess+3*cover);
      hand(n,3*cover,wall(s)?5*cover:-3*cover,-2*touch+4*cover,.2*cover,-.12*guess);
      hand(f,5*touch,4*touch-3*cover,3*touch-3*cover,.21*touch,.19*touch);
    }),

  c_libero: style('先低手劃出防區，轉頭確認旁邊的人，雙臂再往前併。',
    [2.6,1.2,4,.3, 2.2,-.5,3,.2], (s,t,n,f,b)=>{
      const line=beat(t,.25,.33), check=beat(t,.45,.34), join=beat(t,.67,.43);
      body(b,2*line+3*join,3*line+3.5*join,-3*line+check,6*line-3*join,
        3*line-1.4*check,-3*join,2.4*join,-7*check+2*join);
      hand(n,(tight(s)?4:6)*line-2*join,-3*line,-2*line+4.6*join,-.21*line,.2*join);
      hand(f,3*check-2*join,2*check-3*join,4.6*join,.13*check,.2*join);
    }),
  t_chart:  style('落點一明朗就抬手叫後排。',
    [1,.7,-4,.1,.4,-.8,3,.2], (s,t,n,f,b)=>{
      const read=beat(t,.22,.25), show=beat(t,.65,.42), rear=attack(s);
      body(b,read,2*read,-show,5*read-4*show,1.2*read,-2*show,read,11*read-6*show);
      hand(n,3*show,(rear?8:4)*show,5*show,.16*show,-.19*show);
      hand(f,-read,-3*show,-2*show,.12*read,.2*show);
    }),
  t_wake:   style('救球後退到三米線再起跑。',
    [2,-2,3,.3,1.7,-3,4,.5], (s,t,n,f,b)=>{
      const dip=beat(t,.18,.34), retreat=beat(t,.45,.34), push=beat(t,.77,.36);
      body(b,5*dip-1.5*retreat,6*dip+4*push,2*retreat,-7*dip+6*push,-2*retreat+push,-3*push,3*push-3*retreat,4*retreat);
      hand(n,4*dip,attack(s)?6*push:-5*dip,3*dip-6*retreat+5*push,-.13*dip,.18*push);
      hand(f,2*retreat,3*retreat,-6*push+5*dip,.19*push,.12*retreat);
    }),
  t_reef:   style('併攔前先側頭看隊友。',
    [1.8,.8,2,.3,1.6,1.5,1,.1], (s,t,n,f,b)=>{
      const listen=beat(t,.22,.34), follow=beat(t,.43,.36), seal=beat(t,.74,.40), up=wall(s);
      body(b,3*follow,1.5*seal,3*listen-2*seal,6*follow,3*follow,-2*seal,1.2*seal,-12*listen+3*seal);
      hand(n,4*follow-2*seal,(up?7:3)*seal,4*seal,.24*seal,-.14*listen);
      hand(f,3*listen-1.4*seal,2*listen+4*seal,5*seal,.16*follow,.18*seal);
    }),
  t_sail:   style('左臂留到最後才拉開。',
    [1.1,2,5,.2,2.1,-1.8,-4,.5], (s,t,n,f,b)=>{
      const angle=beat(t,.25,.36), hold=beat(t,.56,.44), left=beat(t,.79,.24), go=attack(s);
      body(b,1.6*angle,3*left,3*hold,8*hold-6*left,2*angle+left,2*angle-4*hold,1.5*left,8*angle-2*left);
      hand(n,2*angle,4*hold,6*hold-left,.19*hold,.15*left);
      hand(f,-hold+4*left,2*hold+(go?6:2)*left,2*angle-(go?7:2)*left,-.21*left,-.11*hold);
    }),
  t_rill:   style('側移時把雙手留在膝前。',
    [1.4,1.3,2,.2,1.5,.8,3,.2], (s,t,n,f,b)=>{
      const side=beat(t,.35,.39), palms=beat(t,.61,.47), sink=low(s)?5:2;
      body(b,sink*side,5*side,2*palms,3*side-2*palms,3.3*side,-4*palms,3*palms,6*side);
      hand(n,-2*palms,-5*side,4*palms,.19*palms,.15*side);
      hand(f,2*side-2*palms,-4*palms,4*side+palms,.16*side,.25*palms);
    }),
  t_bank:   style('墊兩個小步搶短球。',
    [.5,2.3,-1,.7,1.2,1.4,-3,.5], (s,t,n,f,b)=>{
      const one=beat(t,.18,.19), two=beat(t,.43,.23), rise=beat(t,.7,.31);
      body(b,2.3*one+2.9*two-1.2*rise,3*two-rise,2*one-3*two,-5*one+5*two,one+1.8*two,-3*rise,one+two+rise,-4*one+6*two);
      hand(n,2*one+3*rise,wall(s)?7*rise:4*rise-3*two,4*two-2*one,.12*two,.17*rise);
      hand(f,2*two,-3*one+2*rise,5*one-3*two,-.13*one,.22*two);
    }),
  t_pearl:  style('救起球就回頭找下一個落點。',
    [2.2,2.1,5,.3,2.4,.4,4,.2], (s,t,n,f,b)=>{
      const scoop=beat(t,.32,.38), turn=beat(t,.63,.34), next=beat(t,.82,.29);
      body(b,5.3*scoop,7*scoop-2*next,3*scoop-3*turn,6*scoop-7*turn,4*scoop-2*next,-3*scoop,3.2*scoop,-11*turn+3*next);
      hand(n,3*scoop-2*turn,-5*scoop+3*turn,6*scoop,.22*scoop,-.17*next);
      hand(f,3*turn,-3*scoop,5*scoop-5*turn,.2*scoop,.19*turn);
    }),
  r_tempo:  style('看著右翼把球留在網前。',
    [.7,.5,-5,.2,.8,-1.1,5,.4], (s,t,n,f,b)=>{
      const fake=beat(t,.21,.25), pause=beat(t,.49,.31), release=beat(t,.67,.21);
      body(b,2.1*fake-release,4*pause-2*release,-2*fake+release,-7*fake+8*release,1.7*fake-2*release,2*pause-4*release,fake+2*release,-11*fake-4*pause+6*release);
      hand(n,2*fake-2*pause,3*fake+(attack(s)?7:3)*release,4*pause-2*release,.23*release,-.18*pause);
      hand(f,2*pause,5*pause-3*release,2*fake+4*release,.14*fake,.18*release);
    }),
  r_brass:  style('退到邊線展肩再切回來。',
    [2.6,-1.5,4,.6,2,-2.3,6,.4], (s,t,n,f,b)=>{
      const open=beat(t,.29,.38), cut=beat(t,.64,.42), call=attack(s);
      body(b,3*open+2*cut,5*cut-2*open,-3*open+3*cut,8*open-10*cut,-3*open+3*cut,-4*open,4*cut-2*open,5*open-4*cut);
      hand(n,6*open-2*cut,3*open+(call?5:2)*cut,-4*open+6*cut,.18*open,.21*cut);
      hand(f,5*open,-4*cut,4*open-6*cut,-.15*cut,.23*open);
    }),
  r_sync:   style('一傳未落就用碎步對點。',
    [.2,2.2,-3,.4,.9,1.6,-1,.8], (s,t,n,f,b)=>{
      const tap=beat(t,.16,.16), step=beat(t,.36,.18), launch=beat(t,.56,.35);
      body(b,2*tap+2.6*step-launch,5*step-2*launch,-2*tap+step,4*tap-4*step,1.6*tap-1.1*step,-3*launch,2.7*step+launch,3*tap-5*step);
      hand(n,-tap+3*step,5*launch-3*tap,5*tap-3*step+2*launch,.19*step,.13*tap);
      hand(f,3*tap,wall(s)?7*launch:3*launch,5*step-4*tap,-.15*tap,.17*launch);
    }),
  r_echo:   style('舉對做完掩護就轉身補位。',
    [1.5,1.3,5,.3,1.7,-.5,4,.2], (s,t,n,f,b)=>{
      const draw=beat(t,.28,.38), check=beat(t,.52,.32), slide=beat(t,.81,.36);
      body(b,1.5*draw+3*slide,4*slide,3*check,-8*draw+7*slide,2*draw-2.5*slide,2*slide-3*draw,2*draw-slide,8*check-4*slide);
      hand(n,3*draw,attack(s)?6*draw-4*slide:-3*slide,4*check,-.17*check,.16*slide);
      hand(f,2*slide,-2*draw-3*slide,5*slide-3*draw,.2*slide,.1*draw);
    }),
  r_swing:  style('斜著進場，揮臂前才收力。',
    [2,2.3,6,.6,.6,-1.8,-5,.4], (s,t,n,f,b)=>{
      const arc=beat(t,.38,.45), cut=beat(t,.68,.28), tip=beat(t,.81,.25);
      body(b,3*arc-tip,4*cut,-4*arc+3*tip,-8*arc+8*cut,3*arc-1.5*cut,-3*arc+2*tip,2.5*cut,5*arc-8*tip);
      hand(n,4*arc-3*tip,5*arc-2*cut,5*cut-4*tip,.23*tip,.22*cut);
      hand(f,4*cut,-2*arc+2*tip,4*arc-5*cut,-.19*cut,-.19*tip);
    }),
  r_bass:   style('雙腳先停好，掌根壓過網。',
    [1.6,.4,0,.1,1.6,.4,0,.1], (s,t,n,f,b)=>{
      const plant=beat(t,.26,.33), palms=beat(t,.53,.31), press=beat(t,.72,.32), up=wall(s);
      body(b,3*plant,3*press,-plant,3*plant-2*press,1.4*plant,-4*palms,2.2*press,4*plant);
      hand(n,2*plant,(up?7:2)*palms,5*press,.21*press,-.16*palms);
      hand(f,2*plant,(up?6:2)*palms,4*press+plant,.25*press,-.16*palms);
    }),
  r_click:  style('先側跨再把雙臂併住。',
    [2.6,.8,4,.3,2,.1,5,.4], (s,t,n,f,b)=>{
      const step=beat(t,.23,.3), join=beat(t,.49,.31), next=beat(t,.69,.31);
      body(b,3*step+2*join,6*join,4*step-next,-6*step+5*join,4*step+join,-3*join,2.2*join,7*step-3*next);
      hand(n,4*step-3*join,-3*step-2*join,6*join,.23*step,.2*join);
      hand(f,2*step-3*next,-4*join,4*next+2*join,.21*join,.23*next);
    }),
  p_stem:   style('藏住肩線最後背舉。',
    [.6,.8,-4,.2,1.2,-.7,3,.2], (s,t,n,f,b)=>{
      const scan=beat(t,.27,.38), back=beat(t,.62,.27), hide=beat(t,.75,.28);
      body(b,2*scan-back,2*scan-3*hide,-2*scan,2*scan-5*hide,scan-1.8*back,-4*back,1.2*scan,12*scan-7*back);
      hand(n,-2*hide,attack(s)?7*back:2*scan,4*scan-3*hide,.18*back,-.17*hide);
      hand(f,-scan,5*hide,3*scan-4*hide,-.16*scan,.24*back);
    }),
  p_ridge:  style('最後一步向前踩得很深。',
    [2.1,3.2,3,.6,1.4,-1.8,6,.3], (s,t,n,f,b)=>{
      const load=beat(t,.24,.37), plant=beat(t,.53,.28), climb=beat(t,.75,.35);
      body(b,3*load+3*plant-2*climb,4*load+3*plant,-3*plant,5*load-6*climb,2*load+2*plant,-4*climb,4*plant,6*load-4*plant);
      hand(n,2*plant,5*climb-4*plant,5*climb-3*load,.17*load,.2*plant);
      hand(f,3*plant,2*load-3*plant,-6*plant+2*climb,.16*plant,-.21*climb);
    }),
  p_ash:    style('盯著二傳抬手才跟跳。',
    [1.8,-.4,-1,.2,1.4,-.2,1,.1], (s,t,n,f,b)=>{
      const watch=beat(t,.33,.48), gather=beat(t,.6,.32), late=beat(t,.81,.25);
      body(b,3.1*gather-1.2*late,2*gather-late,1.5*watch,4*watch-2*gather,2.1*gather,-3*watch-2*late,1.5*late,8*watch-4*gather);
      hand(n,-gather,(wall(s)?7:4)*late-2*gather,4*late,.2*late,-.16*watch);
      hand(f,2*watch,6*late-gather,4*late,.19*late,.1*gather);
    }),
  p_peak:   style('左手拉滿，從右翼沿線打。',
    [2.3,1.5,5,.4,2.4,-2.7,3,.6], (s,t,n,f,b)=>{
      const hold=beat(t,.34,.51), guide=beat(t,.56,.39), left=beat(t,.8,.24), go=attack(s);
      body(b,2.7*hold+left,3*hold-2*guide,4*guide-3*left,8*guide-7*left,3*guide,-4*guide,2*left,6*hold-3*left);
      hand(n,4*guide,go?7*guide:-2*hold,6*guide-2*left,.16*hold,.18*guide);
      hand(f,1.3*hold+5*left,go?5*left:-3*left,4*hold-(go?7:3)*left,-.24*left,.2*hold);
    }),
  p_leaf:   style('攻手落地前先貼過去保護。',
    [.6,1.7,1,.2,1.2,1.2,3,.4], (s,t,n,f,b)=>{
      const shadow=beat(t,.24,.32), pad=beat(t,.49,.36), meet=beat(t,.73,.34);
      body(b,2*shadow+3.1*pad,5*pad+meet,-3*shadow+2*pad,-4*shadow+5*pad,2*pad,2*shadow-3*meet,2*pad+meet,7*shadow-5*pad);
      hand(n,4*shadow-2*pad,-3*pad,3*shadow+4*meet,.17*shadow,.18*meet);
      hand(f,3*pad-2*meet,-4*meet,3*pad+3*meet,.22*pad,.2*shadow);
    }),
  p_grove:  style('橫移後把外側手轉回場內。',
    [2.3,.4,2,.1,1.8,.1,-1,.2], (s,t,n,f,b)=>{
      const cross=beat(t,.26,.35), seal=beat(t,.53,.29), palm=beat(t,.76,.34), up=wall(s);
      body(b,2*cross+2*seal,3*palm,2*cross-2*seal,5*cross-6*seal,3*cross+seal,-4*seal,2*palm,5*cross-4*seal);
      hand(n,5*cross-3*palm,(up?6:2)*seal,5*palm,-.23*palm,-.24*palm);
      hand(f,2*seal,(up?5:2)*seal,4*palm,.17*palm,.2*cross);
    }),
  p_moss:   style('貼著防線看球過攔網。',
    [1.8,1.4,3,.3,2.5,.2,6,.2], (s,t,n,f,b)=>{
      const watch=beat(t,.32,.44), sink=beat(t,.57,.42), carry=beat(t,.79,.28);
      body(b,5*sink+watch,6*sink,-3*watch+2*carry,4*watch-3*carry,2.6*sink,-5*watch,3*sink,9*watch-2*carry);
      hand(n,3*watch-2*carry,-4*sink,5*sink,.15*watch,-.14*carry);
      hand(f,2*watch-carry,-3*sink+carry,4*sink+carry,.21*sink,.19*carry);
    }),
  f_lens:   style('盯著兩個接球員的交界。',
    [.7,.1,-5,.1,1.2,-.5,-3,.3], (s,t,n,f,b)=>{
      const left=beat(t,.2,.21), right=beat(t,.46,.22), reach=beat(t,.69,.32);
      body(b,left+right,2*reach,left-right,4*left-6*right,1.5*right,-2*reach,1.8*reach,11*left-10*right);
      hand(n,2*left,2*left+(attack(s)?6:2)*reach,3*right+2*reach,.15*reach,.19*right);
      hand(f,2*right,2*right+4*reach,4*left+reach,-.21*left,.17*reach);
    }),
  f_dawn:   style('拋球前先把球縫對準目標。',
    [2.1,2.3,-5,.4,1.8,-1.8,5,.6], (s,t,n,f,b)=>{
      const aim=beat(t,.24,.32), toss=beat(t,.48,.33), fold=beat(t,.73,.3);
      body(b,2*aim-toss+3*fold,3*fold,-3*toss+4*fold,7*aim-8*fold,2*toss+fold,-4*toss,3*fold,-7*aim+4*fold);
      hand(n,-aim+3*toss,6*toss-3*fold,5*aim-3*fold,-.21*fold,.17*aim);
      hand(f,3*aim,3*aim-4*fold,2*aim-6*toss+4*fold,.2*toss,-.18*fold);
    }),
  f_arc:    style('快攻前先用指尖報拍。',
    [1,2.2,1,.6,.4,1.6,3,.7], (s,t,n,f,b)=>{
      const count=beat(t,.18,.23), call=beat(t,.41,.25), cut=beat(t,.62,.31);
      body(b,1.8*count+2.2*call-cut,3*call-cut,-2*count+2*cut,-3*count+5*cut,1.5*count+cut,-3*call,2.4*cut,-4*count+7*call);
      hand(n,3*call,6*call-2*cut,5*count+2*call,.23*count,-.19*call);
      hand(f,3*count,-3*count+4*cut,5*cut-4*call,.14*call,.21*cut);
    }),
  f_glint:  style('高拋後兩臂拉到身後助跑。',
    [2,2.4,5,.5,1.6,-2,4,.2], (s,t,n,f,b)=>{
      const read=beat(t,.26,.34), swing=beat(t,.5,.38), rise=beat(t,.73,.37), go=attack(s);
      body(b,2*read+3*swing-rise,5*swing-3*rise,-2*swing,4*read-6*rise,2*read+rise,-4*rise,3*swing,-5*read+6*swing);
      hand(n,4*swing,5*rise-4*swing,(go?-6:-2)*swing+5*rise,-.19*swing,.22*rise);
      hand(f,3*swing,4*rise-3*swing,(go?-7:2)*swing+3*rise,.18*rise,.16*swing);
    }),
  f_prism:  style('左肩先藏起來再變手腕。',
    [1.6,1.7,6,.3,1.1,-1.8,-3,.5], (s,t,n,f,b)=>{
      const hide=beat(t,.3,.44), open=beat(t,.59,.28), turn=beat(t,.74,.28);
      body(b,2*hide+2*turn,3*turn,2*hide-3*open,-6*hide+8*open,3.2*open,-3*open,2.3*turn,-6*hide+7*turn);
      hand(n,-hide+5*open,4*open,5*open-2*turn,.21*open,-.21*turn);
      hand(f,-2*hide+4*turn,3*turn-hide,4*hide-5*open,-.24*turn,.24*turn);
    }),
  f_halo:   style('邊移位邊數攻手的腳步。',
    [1.8,.4,-1,.1,1.1,-.7,3,.2], (s,t,n,f,b)=>{
      const track=beat(t,.23,.34), measure=beat(t,.47,.31), close=beat(t,.71,.36);
      body(b,measure+2*close,3*close,2*track,5*track-4*close,2*measure+close,-3*measure,2*close,10*track-5*measure);
      hand(n,3*track-2*close,(wall(s)?7:3)*close,3*measure+close,.21*measure,-.2*close);
      hand(f,2*measure,4*close+measure,3*close,.17*close,.14*track);
    }),
  f_lux:    style('腳先走，低手從身側兜回來。',
    [2.5,2.1,4,.5,1.5,.6,5,.4], (s,t,n,f,b)=>{
      const step=beat(t,.16,.22), scoop=beat(t,.4,.32), pull=beat(t,.64,.34);
      body(b,2*step+4*scoop,5*scoop+2*step,3*scoop-3*pull,6*step-7*pull,3.8*step+2*scoop,-4*pull,2.5*scoop,6*step-4*pull);
      hand(n,6*scoop-3*pull,-5*scoop+3*pull,4*scoop+pull,-.18*step,.23*pull);
      hand(f,3*step-2*pull,-3*scoop+2*pull,5*pull,.19*scoop,.21*pull);
    }),
};
kin(COURT_STYLE);
