// node dev/transitions.mjs     N=60 FPS=60 node dev/transitions.mjs
import assert from 'node:assert/strict';
import {Match,Path} from '../js/sim.js';
import {tightPass} from '../js/net-play.js';
import {Street} from '../js/street.js';
import {NET,BALL_R} from '../js/config.js';
import {Bot} from './bot/bot.mjs';

function mirror(seed,side,human=null){
  const m=new Match({away:'gale',human,seed});
  m.state='pass';m.sched=[];m.ev=[];m.t=m.rt=1;
  const hands=[];
  for(let i=0;i<2;i++){
    const p=m.court(i).find(p=>p.key==='quick');
    for(const q of m.court(i)){
      q.act={k:'ready',t0:1};
      q.x=q===p?0:4;q.z=q.s*(q===p?.33:8);
      q.goal={x:q.x,z:q.z,spd:1,face:'ball'};
      q.slot=q===p?3:1;
    }
    hands.push(p);
  }
  const passer=m.court(side).find(p=>p!==hands[side]);
  passer.x=0;passer.z=6*passer.s;passer.act={k:'recv',style:'plat',t0:.9,tc:1};
  const pos={x:0,y:1,z:5.62*passer.s};
  Object.assign(m.ball,pos);m.lastTouch=passer;m.touches=1;
  m.scrambles.chance=()=>true;
  assert(tightPass(m,side,passer,pos,.2,Path));
  const e=m.ev.find(e=>e.type==='overpass');
  assert(e.contest);
  for(let n=0;n<130;n++){
    m.update(1/60);
    const hit=m.ev.find(e=>e.type==='joust'||e.type==='netPush');
    if(!hit)continue;
    if(human===null){
      assert.equal(hit.type,'joust');
      assert.equal(hit.p.act.g,hit.other.act.g);
      assert(Math.abs(hands[0].hand(e.th)-hands[1].hand(e.th))<.001);
    }else{
      assert.equal(hit.type,'netPush');
      assert.equal(hit.p.team,1-human);
      assert(!hit.other&&!hands[human].act.contact);
    }
    return hit.p.team;
  }
  assert.fail('missing contact');
}
for(let i=1;i<=100;i++){
  assert.equal(mirror(i,0)+mirror(i,1),1,'server bias on a symmetric joust');
  mirror(i, i%2, 0);
}

const keys=['iron','bolt','crown','tide','beat','pine','flare'];
const dt=1/+(process.env.FPS||30);
for(const street of [false,true]){
  const stats={points:0,attack:0,joust:0,push:0,rescue:0,cover:0,set:0};
  for(let seed=1;seed<=+(process.env.N||14);seed++){
    const m=new Match({seed,human:0,level:'normal',away:keys[(seed-1)%keys.length],target:11});
    if(street)new Street(m);
    m.pauseLen=.1;
    const emit=m.emit.bind(m);
    m.emit=(type,e)=>{
      // The digger keeps sliding until the end of the frame.
      if(type==='rescue'&&e.cover)
        assert(Math.hypot(e.spot.x-e.passer.x,e.spot.z-e.passer.z)>1.14);
      emit(type,e);
    };
    const bot=new Bot(m,{seed,sig:.041,eye:.90,blk:.66});
    let over,pin,plan,score=[0,0];
    for(let n=0;n<30*60/dt&&!m.over;n++){
      if(m.state==='timeout')m.resume();
      bot.frame(dt);m.update(dt);
      for(const e of m.ev){
        const p=e.p;
        if(e.type==='overpass'&&e.tight){
          assert(p.on&&e.to.on&&!e.to.ghost&&e.to.team!==p.team);
          assert(e.pc.y>NET+BALL_R);
          if(e.contest){
            assert.equal(e.pc.z,0);
            assert(e.contest!==p&&e.contest.team===p.team);
          }else assert(e.pc.z*e.to.s>BALL_R);
          over=e;
        }
        if(e.type==='rescue'){
          stats.rescue++;
          assert(e.passer!==p&&e.to!==p&&e.to!==e.passer&&e.to.on&&!e.to.ghost);
          if(e.cover){
            assert(e.cover.on&&!e.cover.ghost);
            assert(![e.to,e.passer,p].includes(e.cover));
            stats.cover++;
          }
          plan=e;
        }
        if(e.type==='setterCover'){
          assert(street&&p.on&&!p.ghost&&p.act.protect&&p!==e.to&&p!==e.passer&&e.th>e.t);
          stats.cover++;
        }
        if(e.type==='rescueSet'){
          assert(plan?.p===p&&e.passer===plan.passer);
          assert(e.to.on&&!e.to.ghost&&e.to!==p&&e.cover!==e.to);
          if(e.cover)assert(e.cover===plan.cover);
          stats.set++;plan=null;
        }
        if(e.type==='joust'||e.type==='netPush'){
          assert(over?.contest);
          assert(Math.abs(over.th-e.t)<1e-5&&p.act.contact?.t===over.th);
          assert([over.to,over.contest].includes(p)&&e.target.z*p.s<0);
          if(e.type==='joust'){
            assert(p.team!==e.other.team&&e.other.act.contact?.t===over.th&&e.hold>0);
            stats.joust++;
          }else{
            assert(!e.other&&!e.hold);
            stats.push++;
          }
          pin=e;over=null;
        }
        if(e.type==='netRelease'){
          assert(pin?.p===p&&e.other===pin.other);
          assert(Math.abs(e.t-pin.t-pin.hold)<1e-5&&e.pos.y>NET&&Number.isFinite(e.speed));
          pin=null;
        }
        if(e.type==='attack'&&e.overpass){
          assert(over?.to===p&&!over.contest);
          assert(e.pos.z*p.s>0&&p.team!==over.p.team);
          stats.attack++;over=null;
        }
        if(e.type==='point'){
          assert(!pin);
          score[e.win]++;stats.points++;
          if(e.why==='tool')assert(e.loss.p===m.lastTouch&&e.loss.reason==='block');
          if(e.loss?.p)assert(e.loss.p.team!==e.win&&!e.loss.p.ghost);
          assert.deepEqual(m.score,score);
          plan=over=null;
        }
      }
      m.ev.length=0;
    }
    assert(m.over,'stuck match '+seed);
  }
  console.log(street?'3v3':'6v6',stats);
  if(!process.env.N)assert(stats.cover>0);
  if(!street&&!process.env.N)for(const k in stats)assert(stats[k]>0,k);
}
