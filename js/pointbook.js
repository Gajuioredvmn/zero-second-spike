// A per-match observation of live play. Keep coordinates and names only,
// never the scene, controller, RNG, player objects, or the active score.
import {HALF_W,ATTACK_LINE,BALL_R} from './config.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const valid=q=>q&&Number.isFinite(q.x)&&Number.isFinite(q.y)&&Number.isFinite(q.z);
const point=(t,q)=>({t,x:q.x,y:q.y,z:q.z});
const contacts={serve:'發球',attack:'扣球',block:'攔網',set:'托球',recv:'接球',net:'擦網',
  brush:'碰身',joust:'網上爭球',netPush:'探頭球',netRelease:'壓球',shank:'接偏',overpass:'過網球'};
const name=e=>e.type==='attack'?(e.tip?'吊球':e.kind==='roll'?'輕推':e.overpass?'探頭球':'扣球'):
  e.type==='serve'?(e.p?.act?.style==='float'?'飄球':'發球'):contacts[e.type];
const why={tool:'打手出界',net:'掛網',out:'出界',stuff:'攔網得分',ace:'發球得分',kill:'扣球得分',in:'落地'};

// Number the zones as their defenders see them, looking at the net.
export function zone(q){
  if(!q||!q.inn)return null;
  const side=q.z>0?0:1;
  const x=side?-q.x:q.x;
  const col=clamp(Math.floor((x+HALF_W)*3/(2*HALF_W)),0,2);
  const row=Math.abs(q.z)<=ATTACK_LINE?0:1;
  return {side,id:[[4,3,2],[5,6,1]][row][col]};
}
export function grid(list){
  const counts=[Array(7).fill(0),Array(7).fill(0)];
  for(const r of list){
    const z=zone(r.floor);
    if(z)counts[z.side][z.id]++;
  }
  return counts;
}

function push(track,t,q){
  if(!valid(q)||!Number.isFinite(t))return;
  const end=track[track.length-1];
  if(end&&t<end.t-1e-6)return;
  if(end&&Math.abs(t-end.t)<1e-6)track.pop();
  track.push(point(t,q));
}

// Piecewise interpolation between observations. Touches and first ground
// contact are exact samples even if they fall between two rendered frames.
export function locate(r,t){
  const track=r.track;
  let lo=0,hi=track.length-1;
  if(t<=track[0].t)return track[0];
  if(t>=track[hi].t)return track[hi];
  while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(track[mid].t>t)hi=mid;else lo=mid;
  }
  const a=track[lo],b=track[hi],w=(t-a.t)/(b.t-a.t);
  return {x:a.x+w*(b.x-a.x),y:a.y+w*(b.y-a.y),z:a.z+w*(b.z-a.z),t};
}

export class PointBook{
  constructor(){
    this.points=[];
    this.clear();
  }
  clear(){
    this.live=null;
    this.tail=null;
  }
  see(e){
    const {type,t}=e;
    if(type==='newRally')return this.clear();
    if(type==='toss'||(!this.live&&(type==='serve'||type==='attack'))){
      this.clear();
      this.live={track:[],touches:[],shot:null,floor:null};
    }
    const r=this.live;
    if(!r)return;
    if(Object.hasOwn(contacts,type)){
      const touch={t,name:e.p?.d?.name||'',team:e.p?.team,kind:name(e),type};
      // Receiver speed describes the incoming ball. Only serve and attack
      // carry the outgoing launch speed, so store these separately.
      if(type==='serve'||type==='attack'){
        touch.speed=e.speed;
        r.shot=touch;
      }
      r.touches.push(touch);
      push(r.track,t,e.pos);
    }else if(type==='floor'&&valid(e.pos)){
      const q={...point(t,e.pos),y:BALL_R};
      r.floor={...q,inn:!!e.inn,speed:e.speed,bounce:e.rebound?.speed};
      push(r.track,t,q);
    }else if(type==='point'){
      this.clear();
      if(!r.floor||!r.track.length)return;
      r.score=e.score.slice();
      r.win=e.win;
      r.n=r.score[0]+r.score[1];
      r.label=why[e.why]||'落地';
      r.after=r.touches.slice(r.shot?r.touches.indexOf(r.shot)+1:0);
      if(e.why==='kill'){
        if(r.after.length)r.label='進攻得分';
        else if(r.shot)r.label=r.shot.kind+'得分';
      }
      r.start=r.track[0].t;
      r.end=r.floor.t;
      this.points.push(r);
      this.tail=r;
    }
  }
  capture(m){
    const r=this.live||this.tail;
    if(!r||!valid(m.ball))return;
    const t=m.t;
    if(this.tail){
      // Stop on second contact with the floor or when play resumes. This
      // also preserves redirections off another player after the whistle.
      if(m.state!=='point'||t-r.floor.t>1.4||m.ball.held||!m.ball.free){this.tail=null;return;}
      if(t<=r.floor.t+1e-6)return;
      if(m.ball.y<=BALL_R+1e-6)this.tail=null;
    }
    const prev=r.track[r.track.length-1];
    if(prev&&t-prev.t<1/60-1e-6&&(this.live||this.tail))return;
    push(r.track,t,m.ball);
    if(r.floor)r.end=r.track[r.track.length-1].t;
  }
}
