// A controlled rally for the career book. No save, team changes, AI
// execution, active match, or draw from the live match's RNG.
import {Match,Path} from './sim.js';
import {BALL_R,G} from './config.js';
import {contactHeight,toBall} from './reach.js';

export function trialPlayer(up,stat,by=0,surface='hall'){
  const sheet={...up,n:{...up.n}};
  if(by>0)sheet[stat]=(sheet[stat]||0)+by/100;
  const m=new Match({away:'iron',seed:312,human:0,up:{me:sheet},surface});
  const p=m.teams[0].all.find(q=>q.key==='me');
  // Compare full-strength solo play, without a changing partner bonus.
  p.near=0;m.able(p);
  return {m,p};
}

export function trial(up,stat,by=0,surface='hall',target=6.3){
  const {m,p}=trialPlayer(up,stat,by,surface);
  const rating=stat==='sta'?p.sb*100:p.d[stat]*100;
  const common={rating,stat};
  if(stat==='spd')return {...common,pace:p.spd,reach:p.spd*.75};
  if(stat==='rec'){
    m.shove(p,{path:{vel:()=>({x:0,z:24})},spd:24,grade:'g',info:{}});
    return {...common,push:p.shv.d*100,stop:p.shv.T*1000};
  }
  if(stat==='blk')return {...common,block:p.reach+p.blkH,air:Math.sqrt(2*p.blkH/G)*1000};
  if(stat==='sta'){
    m.state='rally';p.vx=5;
    for(let i=0;i<180;i++)m.breathe(1/60);
    p.vx=0;
    for(let i=0;i<2;i++){p.air={};m.breathe(0);}
    p.air=null;p.down=m.t+.5;m.breathe(0);
    return {...common,spent:100*(1-p.sta),left:100*p.sta};
  }
  const serve=stat==='srv';
  const pos={x:1.3,y:contactHeight(p,serve),z:serve?8.95:.74};
  m.setPath(new Path(0,pos,{x:0,y:0,z:0},0));
  m.act(p,serve?'serve':'hit');m.ev=[];
  // This is a clean strike, without charge, special, approach or defence.
  m.contact({p,hg:'p',jg:'p',target:{x:-.8,z:-target},opt:serve?'SV':'L',pc:pos});
  const path=m.ball.path,land=path.tDown(BALL_R);
  const ball=path.at(land),v=path.vel(land);
  m.t=land;m.floor(path,0);
  const r=m.ev.find(e=>e.type==='floor').rebound;
  const at=t=>t<land?path.at(t):{x:ball.x+r.vx*(t-land),
    y:BALL_R+(t-land)*(r.vy-G*.5*(t-land)),z:ball.z+r.vz*(t-land)};
  return {...common,launch:m.attackInfo.spd*3.6,bounce:r.speed*3.6,rebound:r,
    height:r.height,ms:land*1000,air:toBall(p.jumpH)*1000,spike:pos.y,block:p.reach+p.blkH,
    angle:Math.atan2(-v.y,Math.hypot(v.x,v.z))*180/Math.PI,velocity:t=>t<land?path.vel(t):{x:r.vx,y:r.vy-G*(t-land),z:r.vz},at,land,until:land+2*r.vy/G};
}

export const units={
  pow:[['launch','扣球初速','km/h',1],['bounce','反彈初速','km/h',1],['ms','飛行時間','毫秒',1]],
  srv:[['launch','跳發初速','km/h',2],['bounce','反彈初速','km/h',2],['ms','飛行時間','毫秒',1]],
  jump:[['spike','扣球打點','公分',1,100],['block','攔網高度','公分',1,100],['air','起跳至扣球','毫秒',1]],
  spd:[['pace','場內跑速','m/s',3],['reach','跑 0.75 秒','公分',1,100]],
  rec:[['push','後退距離','公分',2],['stop','緩衝時間','毫秒',1]],
  blk:[['block','攔網高度','公分',2,100],['air','起跳至頂點','毫秒',2]],
  sta:[['spent','消耗體力','%',2],['left','剩餘體力','%',2]]
};
export const tests={
  pow:'固定打點、落點與出手時機，第一次落地就判分。',
  srv:'在底線跳發，瞄準同一個位置。需要過網的高度越多，球速提升越小。',
  jump:'以標準托球比較理想打點。想再改方向，要在蓄滿或放手前操作。',
  spd:'以正常球場的穩定跑速比較。實戰還要考慮起步、轉身和煞車。',
  rec:'用前臂接時速 86.4 公里的扣球，固定為良好判定。後退越少，越快能回位。',
  blk:'在網前原地起跳，固定為完美判定。攔網能力也影響壓手和觸球後的回震。',
  sta:'滿體力起跑，秒速 5 公尺跑 3 秒、起跳 2 次、撲救 1 次。連跳支撐另計。'
};
export function describe(up,key,inc){
  const [field,label,unit,digits,scale=1]=units[key][0];
  const a=trial(up,key),b=trial(up,key,inc);
  if(b.rating-a.rating<1e-6)return '常態已達上限';
  const diff=(b[field]-a[field])*scale;
  return label+'約 '+(diff>0?'+':'')+diff.toFixed(digits)+' '+unit;
}
