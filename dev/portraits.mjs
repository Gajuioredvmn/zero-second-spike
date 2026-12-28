import assert from 'node:assert/strict';
import { PLAYERS } from '../js/looks.js';
import { PANEL } from '../js/camera.js';
import { MOODS } from '../js/mimic.js';
import { Animator } from '../js/anim.js';
import { Film, SIGNATURE } from '../js/film.js';
import { CAM } from '../js/joy.js';
import { cardOf, SIGN } from '../js/own.js';

// Intro and VS are independent of the earned photo deck. A player looks
// up during her name call, then continues the same preparation.
const bearings = new Set(), greetings = new Set();
const panel = {};
assert.equal(PANEL.body(panel,.35,1.7,'white',true).look,true);
assert.equal(PANEL.body(panel).look,false);
function entrance(key, still) {
  const player=Object.assign(Object.create(Animator.prototype),{
    p:{key,d:PLAYERS[key]},left:!!PLAYERS[key].lefty,seed:.3,t:0
  });
  const act=player.p.act={k:'pose',on:true,t0:0,still};
  const track=[];
  for(let frame=-1;frame<=135;frame+=2){
    const t=frame/60;
    player.t=2+t;
    const S=player.S={drop:0};
    player.posing((_,__,opts)=>Object.assign(S,opts),t,act);
    assert(!S.hy && !S.legp && !S.hop,key+' airborne');
    const side=player.left?1:-1;
    assert.notDeepEqual([S.solo[side].q1,S.solo[-side].q1],
      [SIGN[key].o.a,SIGN[key].o.b],key+' queued a portrait');
    for(const arm of Object.values(S.solo)){
      assert(['hips','chest','knee'].includes(arm.q1[0]),key+' hand at face');
      assert(arm.e>=0 && arm.e<=1,key+' invalid weight');
    }
    const face=player.feel(t)[1];
    assert(MOODS[face] && ['easy','calm','cool','focus','think'].includes(face),key+' '+face);
    assert(Object.values(S.cp).every(Number.isFinite));
    assert(Math.abs(S.cp.shift)<.1 && Math.abs(S.cp.nod)<16 && S.drop<.14,key);
    if(still){
      assert(!S.warm && !S.look);
      if(frame===51)assert(S.solo[player.left?1:-1].e>.6,key+' missing preparation');
      if(frame===135)assert(Object.values(S.solo).every(q=>q.e===0),key+' frozen pose');
    }else{
      const quiet=player.S={drop:0};
      player.arrive((_,__,opts)=>Object.assign(quiet,opts),quiet);
      assert.deepEqual(S.solo,quiet.solo,key+' interrupted preparation');
      assert.deepEqual(S.spread,quiet.spread,key+' shifted stance');
      if(t>=.87 || t<=0)assert.deepEqual(S,quiet,key+' held greeting');
      if(frame===17)assert(S.look>.4 && S.cp.nod>0,key+' no acknowledgement');
    }
    track.push([S.cp,face,S.drop]);
  }
  // The opposing captain can still have her VS action assigned when
  // the home introductions start. It must not replay the panel pose.
  if(still){
    Object.assign(player,{court:true,m:{state:'intro'}});
    Object.assign(player.p,{on:true,vx:0,vz:0});
    player.choose(1,1/60);
    assert(player.S.warm && !player.S.entry,key+' stale VS');
  }
  return track;
}

const pairs = new Set(), poses = new Set();
for (const key in PLAYERS) {
  const film = new Film({onCourt:true}), seen = new Set();
  const big = new Film({onCourt:true}), special=big.card({key},true);
  assert.equal(special,key+':'+SIGNATURE[key]);
  assert(cardOf(special).T>0 && big.card({key},true)!==special);
  const photo=JSON.stringify(cardOf(key+':photo0').k), sign=JSON.stringify(SIGN[key].o);
  const first=entrance(key,true);
  const line=entrance(key,false);
  assert.notDeepEqual(line,first);
  greetings.add(JSON.stringify(line));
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
