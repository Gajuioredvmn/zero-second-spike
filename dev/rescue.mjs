import {RIVALS} from '../js/config.js';
// node dev/rescue.mjs — actual rig, controlled late crossovers and misses.
// For full match contact and arm-length checks see contacts.mjs and longreach.mjs.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import {Character,loadModel} from '../js/figure.js';
import {loadMotion} from '../js/motion.js';
import {lookOf} from '../js/looks.js';
import {Match} from '../js/sim.js';
import {Animator} from '../js/anim.js';
import {touchBall} from '../js/ink7.js';
import {displayBall} from '../js/contact.js';
import {BALL_R,PLAYERS} from '../js/config.js';

globalThis.fetch=async path=>({json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
THREE.TextureLoader.prototype.load=(_,done)=>done(new THREE.Texture());
await loadMotion();
const kit={k:Array(8).fill('#ffffff'),s:Array(3).fill('#ffffff')};
const m=new Match({human:0,seed:1,level:'normal',away:'iron',target:3});
const p=m.players.find(q=>q.key==='i_wall');
const look=lookOf(p.key);
const c=new Character(await loadModel(look.style),look,kit,{height:p.d.h});
Object.assign(p,{on:true,x:0,y:0,z:-4,yaw:0,vx:0,vz:0,air:null,down:0,ox:0,oz:0});
Object.assign(m,{state:'set',t:1,beat:null,hold:false});
const rig=new Animator(c,p);
rig.seed=.3; rig.ph=0; rig.placeFeet();
const ball=(x,y,z)=>({x,y,z:z-4});
const play=(pos,how='roll')=>({k:'recv',t0:.6,tc:1,p:pos,style:'dive',how,sd:1,gx:0,gz:-4});
function step(t,ev=[]){
  m.t=t; m.ev=ev;
  rig.update(t,1/60,1/60,m,m.ball);
  for(const v of c.wp)assert(Number.isFinite(v.x+v.y+v.z));
  return rig.S;
}
for(const side of [-1,1]){
  const a=play(ball(side*.18,.40,.38));
  assert.equal(rig.planSave(a,-.20).j,side>0?22:26);
  for(const [x,y,z] of [[.24,.4,-.32],[.62,.4,.25],[.17,.68,.27],[.15,.4,.08],[.17,.4,1.35]]){
    assert.equal(rig.planSave(play(ball(side*x,y,z)),-.2).j,0,'unsafe foot lane');
  }
  p.x=0;
  p.act=play(ball(side*.24,.17,.89),'slide');
  const first=step(.80), {md,yaw}=rig.rescue;
  assert.equal(md,side<0);
  assert(first.ik?.h);
  p.x=side*.37;
  const crossed=step(.80+1/60);
  assert.equal(crossed.ik.h,first.ik.h);
  assert.equal(crossed.l.m,md);
  assert(Math.abs(rig.rescue.yaw-yaw)<=5.2/60+1e-6);
  assert.equal(step(1).ik.h,first.ik.h);
  p.x=0;
}
let misses=0;
for(const how of ['roll','slide','dive','pass']){
  for(const reason of ['whiff','none','miss','shank']){
    const a=play(ball(.18,.40,.38),how);
    if(how==='pass')a.style='plat';
    p.fell=null; p.down=0; p.act=a;
    if(reason==='whiff')a.whiff=true;
    step(.79);
    if(reason==='none')a.none=1;
    const s=step(1,[{p,type:reason}]);
    if(reason==='shank'){
      assert(!s.missedDig && (s.ik || s.kick),'deflection still needs real contact');
      continue;
    }
    function noCatch(S) {
      assert(S.missedDig && !S.ik && !S.warp && !S.kick && !c.kick && c.saveHand==null,reason);
    }
    noCatch(s);
    if(how!=='pass'){
      m.fall(p);
      p.act={k:'ready',t0:1};
      for(let i=1;i<=9;i++)noCatch(step(1+i/60));
    }
    misses++;
  }
}
// The nearer exit can be underneath the floor or through a rolling
// player's own torso. Neither is a valid visual contact.
const far=new THREE.Vector3(1.1,1,1.1);
const wp=Array.from({length:28},()=>far.clone());
wp[9].set(0,.18,0);
const hand=new THREE.Vector3(0,.17,0);
const model={wp,scale:1,joined:0,handPieces:()=>({a:[hand],b:[hand],r:[.03]})};
const low=Object.freeze({x:0,y:BALL_R+.002,z:0});
const clear=displayBall(low,[model]);
assert(clear.y>=BALL_R && hand.distanceTo(clear)>=BALL_R+.03);
assert.equal(displayBall(low,[]),low);
assert.equal(displayBall({...low,contact:true,y:.07},[]).y,BALL_R);
wp[9].set(.07,.39,.03);
wp[8].set(.24,.48,.08);
wp[4].set(.04,.63,.05);
wp[2].set(.04,.86,.05);
hand.set(.045,.39,.03);model.joined=1;
const centre=new THREE.Vector3(0,.4,0);
const shown=displayBall(centre,[model]);
assert(centre.distanceTo(shown)<.14 && shown.y>=centre.y);
assert(hand.distanceTo(shown)>=BALL_R+.03);
console.log('Crossover, foot lanes, floor, rolling platform and',misses,'misses OK');

// A borderline serve near the receiver can still be taken on the final
// frame. Test the handover to the next assignment, the same ball left
// alone and a frozen impact, including the reserve players.
const checked=new Set();
const reserves=['setter','xia','han','tang','elegant','tower'];
for(const [away,six] of [...RIVALS.map(k=>[k]),['iron',reserves]]){
  const match=new Match({human:0,seed:1,level:'normal',away,six,target:3});
  for(const player of match.players){
    if(checked.has(player.key))continue;
    const look=lookOf(player.key);
    const model=new Character(await loadModel(look.style),look,kit,{height:player.d.h});
    checkLine(match,player,model);
    checked.add(player.key);
  }
}
assert.deepEqual(checked,new Set(Object.keys(PLAYERS)));
console.log(checked.size,'players on both sidelines: final-frame pass, frozen contact and untouched ball OK');

function checkLine(m,p,c){
  const rig=new Animator(c,p);
  rig.seed=.3;rig.ph=0;
  function frame(t,dt=1/60){
    m.t=t;m.ev=[];
    rig.update(t,dt,1/60,m,m.ball);
    for(const v of c.wp)assert(Number.isFinite(v.x+v.y+v.z),p.key);
  }
  for(const side of [-1,1])for(const take of [true,false]){
    const P=ball(side*.15,.708,.39);
    Object.assign(p,{on:true,x:0,y:0,z:-4,yaw:0,vx:0,vz:0,air:null,ox:0,oz:0,
                     act:{...play(P,'pass'),style:'leave'},fell:null,down:0});
    Object.assign(m,{beat:{kind:'recv',who:p},lastTouch:null,touches:0,state:'toss'});
    rig.tail=null;rig.placeFeet();
    for(let j=19;j>0;j--)frame(1-j/60);
    const wrist=c.wp[9].clone();
    m.beat=null;
    if(take){
      p.act.style='plat';
      p.act={k:'ready',t0:1};
      Object.assign(m,{lastTouch:p,touches:1,state:'pass'});
    }
    frame(1);
    const e={p,type:'recv',style:'plat',pos:P};
    const centre=new THREE.Vector3().copy(P);
    assert(wrist.distanceTo(c.wp[9])<.15,'last input made the wrist jump');
    if(take){
      for(const frozen of [false,true]){
        if(frozen)frame(1,0);
        assert(c.wp[9].distanceTo(c.wp[16])<.064*c.scale,'unjoined platform');
        const shown=displayBall(touchBall(P,c,e,BALL_R),[c]);
        assert(centre.distanceTo(shown)<.002,'line pass pulled the ball off its path');
      }
    }else{
      assert(centre.distanceTo(displayBall(P,[c]))<.00001,'unplayed line ball deflected');
    }
  }
}
