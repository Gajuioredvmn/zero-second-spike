// node dev/block-contact.mjs — run the real net event and its receive
// hand-off, without using the last rendered frame for the block decision.
import assert from 'node:assert/strict';
import { Match, Path } from '../js/sim.js';
import { G, NET, HALF_W, BALL_R } from '../js/config.js';

function challenge({x=2.14, y=2.67, near=0, far=-.6, depth=.36, before=.35,
  special=false, high=true, kind='spike', single=false, partner=false, lean=0,
  moving=0, late=false, mirror=1, expect}={}) {
  const m=new Match({seed:7,human:0,away:'iron',level:'normal',
    six:['setter','ace','tower','lefty','elegant','quick']});
  const one=key=>m.players.find(p=>p.key===key);
  const pair=[one('elegant'),one('tower')], hitter=one('i_violet');
  const t=2.25, dx=3*mirror;
  const path=new Path(t-.09,{x:x*mirror-dx*.09,y:y+.09*4-.5*G*.09**2,z:-1.8},
    {x:dx,y:-4+G*.09,z:20},-G);
  m.ev=[];m.sched=[];m.beat=null;m.t=path.t0;m.state='cross';
  m.attackInfo={p:hitter,t:m.t,spd:20,kind,tier:1,special};
  m.lastTouch=hitter;
  for(const [i,p] of pair.entries()){
    const tj=t-before;
    Object.assign(p,{x:(x+(i?near:far))*mirror,z:depth,
      act:{k:'blk',g:'p',tj,lean:lean*mirror},vx:moving*mirror,vz:0,
      air:!i && single ? null : {t0:tj,v:3.55}});
  }
  m.blk={list:pair,big:high?pair[1]:null,def:0};
  m.setPath(path);
  m.afterCross(path,1);
  const predicted=!!expect;
  assert.equal(m.hands(0),predicted||late);
  const cross=m.sched.find(e=>e.tag==='ball');
  assert.ok(cross);
  const dt=cross.t-m.t;
  m.t=cross.t;
  for(const p of pair)p.x+=p.vx*dt;
  if(late)pair[1].air=null;
  const positions=pair.map(p=>[p.x,p.z]);
  m.sched.splice(m.sched.indexOf(cross),1);
  cross.fn();
  assert.deepEqual(positions,pair.map(p=>[p.x,p.z]),'do not teleport a blocker');
  const hits=m.ev.filter(e=>e.type==='block');
  assert.equal(hits.length,Number(predicted));
  if(!predicted){
    assert.equal(m.lastTouch,hitter);
    assert.equal(m.ball.path,path);
    assert.equal(m.stats.blocks[0],0);
    assert.ok(!m.offBlock && !m.wallP && pair.every(p=>!p.act.wallHand && !p.act.contact));
    return m;
  }
  const b=partner?pair[0]:pair[1], e=hits[0];
  assert.equal(e.p,b);
  assert.equal(m.lastTouch,b);
  assert.equal(e.result,expect);
  assert.equal(e.big,high&&!partner&&!special);
  assert.deepEqual(e.pos,b.act.bp);
  assert.equal(b.act.contact.t,m.t);
  assert.equal(b.act.contact.result,expect);
  assert.equal(m.stats.blocks[0],Number(expect==='stuff'));
  assert.ok(pair.every(p=>p===b || !p.act.wallHand && !p.act.contact));
  return m;
}

// #15 hits outside both #11 and #12. Even the high wall has to miss.
// The back row gets a live command and the clock for that exact ball.
for(const mirror of [-1,1]){
  const m=challenge({near:-1.94,far:-1.30,mirror});
  assert.equal(m.dig.def,0);
  assert.equal(m.beat.kind,'recv');
  assert.equal(m.beat.done,false);
  assert.ok(m.realLeft()>0);
  challenge({near:-.79,far:-.13,partner:true,mirror,kind:'tip',expect:'touch'});
  challenge({mirror,expect:'stuff'});
  challenge({near:.41,mirror,high:false,single:true,expect:'side'});
  challenge({near:.50,lean:-.14,high:false,single:true,mirror,expect:'side'});
  challenge({near:.52,depth:.53,y:2.89,mirror,single:true});
  challenge({near:.56,far:1.15,mirror});
  challenge({near:-.67,moving:3.3,far:-1.26,mirror,expect:'stuff'});
}
challenge({y:2.86,high:false,expect:'touch'});
challenge({y:3.15});
challenge({depth:1.01});
challenge({depth:.06});
challenge({before:.051});
challenge({before:.685});
challenge({late:true});
challenge({x:HALF_W+BALL_R+.03});
challenge({special:true,expect:'touch',y:2.86});
challenge({kind:'tip',single:true,near:1.94});
challenge({kind:'tip',y:NET+.14,expect:'stuff'});

// A quick swing can be scheduled four milliseconds into a physics step.
// This edge-of-reach case crossed the cutoff twice and left a 12 cm gap.
{
  const m=new Match({seed:58,human:0,away:'bolt'});
  const p=m.court(0).find(p=>p.key==='quick');
  const tn=158.84104684872287, rise=.3065012906836273;
  const N={x:.3666275109301834,y:2.6468672204406922,z:0};
  m.t=158.79882750087108;
  const t0=m.poseTime=m.t-.004;
  m.attackInfo={p:m.court(1)[0],kind:'spike'};
  Object.assign(p,{
    x:.09767434889920158,z:.42075726671063063,
    vx:.3377660220745532,vz:-.7229388889312016,act:{k:'blk'},
    air:{t0:tn-rise,v:(2.594920700357439-p.reach+.5*G*rise**2)/rise}
  });
  assert.equal(m.netReach(0,N,tn)?.p,p,'preview should reach the ball');
  m.poseTime=undefined;
  m.t=tn-.012;
  p.x+=p.vx*(m.t-t0);
  p.z+=p.vz*(m.t-t0);
  assert.equal(m.netReach(0,N,tn)?.p,p,'same player at the gate');
}
console.log('Block OK: high/regular, lateral reach, seam, near tip, late miss, live receive');
