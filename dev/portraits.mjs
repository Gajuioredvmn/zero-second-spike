import assert from 'node:assert/strict';
import { PLAYERS } from '../js/looks.js';
import { PANEL } from '../js/camera.js';
import { MOODS } from '../js/mimic.js';
import { Animator } from '../js/anim.js';
import { Film, SIGNATURE } from '../js/film.js';
import { CAM } from '../js/joy.js';
import { cardOf, SIGN } from '../js/own.js';

// Isolate the presentation layer above idle2. Both the VS panel and the
// named introduction must finish one greeting without an airborne frame.
const bearings = new Set(), greetings = new Set();
const panel = {};
assert.equal(PANEL.body(panel,.35,1.7,'white',true).look,true);
assert.equal(PANEL.body(panel).look,false);
function entrance(key, still) {
  const player=Object.assign(Object.create(Animator.prototype),{
    p:{key,d:PLAYERS[key]},left:!!PLAYERS[key].lefty,seed:.3,t:0
  });
  const act=player.p.act={k:'pose',on:true,t0:0,still};
  const expressions=new Set();
  const side=player.left?1:-1, sign=SIGN[key], track=[];
  for(const frame of [-1,0,6,12,18,24,30,36,42,48,72,135]){
    const S=player.S={drop:0};
    player.posing(()=>{},frame/60,act);
    if(frame<0){assert(!S.solo);continue;}
    assert.equal(S.hy,0,key+' jump');
    assert(!S.legp,key+' kick');
    assert.equal(S.solo[side].q1,sign.o.a,key+' dominant hand');
    assert.equal(S.solo[-side].q1,sign.o.b,key+' other hand');
    assert.equal(player.cardE[1],sign.e,key+' expression');
    const {shift,bank,roll,tw,pitch,drop,turn,nod,tilt,greeting}=S.cp;
    assert(MOODS[greeting] && player.feel(frame/60)[1]===greeting,key+' presentation expression');
    expressions.add(greeting);
    const body=[shift,bank,roll,tw,pitch,drop,turn,nod,tilt];
    assert(body.every(Number.isFinite));
    assert(Math.abs(shift)<=.05 && Math.abs(bank)<=4 && Math.abs(tilt)<=6 && Math.abs(nod)<=5,key);
    if(frame===0)assert(body.every(v=>v===0),key+' abrupt entry');
    if(frame>=48){
      assert(Math.abs(shift)>.03 && shift*bank>0 && bank*roll<0,key+' missing counterbalance');
      assert(S.look>.6 && nod<0,key+' never lifted gaze');
      assert.notEqual(greeting,'wink',key+' held wink');
      if(frame>48)assert.deepEqual(body,track.at(-1),key+' repetitive sway');
    }
    track.push(body);
  }
  assert.equal(expressions.size,2);
  greetings.add([...expressions].join('/'));
  return track;
}

const pairs = new Set(), poses = new Set();
for (const key in PLAYERS) {
  const film = new Film(), seen = new Set();
  const big = new Film(), special=big.card({key},true);
  assert.equal(special,key+':'+SIGNATURE[key]);
  assert(cardOf(special).T>0 && big.card({key},true)!==special);
  const photo=JSON.stringify(cardOf(key+':photo0').k), sign=JSON.stringify(SIGN[key].o);
  const first=entrance(key,true);
  assert.deepEqual(entrance(key,false),first);
  bearings.add(JSON.stringify(first));
  assert.equal(JSON.stringify(SIGN[key].o),sign);
  assert.equal(JSON.stringify(cardOf(key+':photo0').k),photo);
  const { a, b } = SIGN[key].o;
  poses.add(JSON.stringify([a, b]));
  for (let point = 0; point < 17; point++) {
    const id = film.card({ key }, false);
    assert(!seen.has(id), id);
    seen.add(id);
    const J = cardOf(id);
    assert(J && J.T > 0);
    if (point < 4) {
      assert(J.portrait && J.finish && J.portrait !== J.finish);
      assert(CAM[film.view(id, false)]);
      pairs.add(J.portrait + '/' + J.finish);
    }
  }
}
assert.equal(bearings.size,31);
assert.equal(greetings.size,31);
assert.equal(poses.size, 31);
assert.equal(pairs.size, 124);
console.log(poses.size, 'introductions,', pairs.size, 'photo sequences, 17 points per player OK');
