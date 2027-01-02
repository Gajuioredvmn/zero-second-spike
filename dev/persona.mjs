// node dev/persona.mjs — changing a recording must never change how an athlete plays.
import assert from 'node:assert/strict';
import { PLAYERS } from '../js/config.js';
import { Player } from '../js/sim.js';
import { SIGNATURE } from '../js/film.js';
import { MINE, cardOf } from '../js/own.js';
import { styleFor, dance } from '../js/mistakes.js';
import { fresh, dress, applyPersona, voices, motions, motionKey, voiceKey, NATURES } from '../js/career.js';
import { readDraft } from '../js/creator.js';
import { applyLook, readLook } from '../js/appearance.js';

const base=fresh();
assert.equal(new Set(voices).size,77);
assert.equal(new Set(motions).size,59);
for(const [nature,[k]] of NATURES.entries()){
  const legacy={...base,nature};
  for(const bad of ['me','__proto__','missing',[],{},null,undefined]){
    const d=readDraft(base,{...legacy,voice:bad,motion:bad});
    dress(d);
    assert.equal(PLAYERS.me.voice,k);
    assert.equal(PLAYERS.me.motion,k);
  }
}
const stats=({motion,voice,...p})=>p;
dress(base);
const before=stats(PLAYERS.me);
for(const motion of motions){
  for(const voice of voices){
    const d=readDraft(base,JSON.parse(JSON.stringify({...base,motion,voice})));
    const look=applyLook(d,readLook('F1143550272'));
    assert.equal(voiceKey(look),voice);
    assert.equal(motionKey(look),motion);
    applyPersona(look);
    const player=new Player('me',0,'OH');
    assert.equal(player.d.voice,voice);
    assert.equal(player.d.motion,motion);
    assert.deepEqual(stats(player.d),before);
    assert.equal(SIGNATURE.me,SIGNATURE[motion]);
    assert.deepEqual(MINE.me,MINE[motion]);
    assert.equal(styleFor('me').mood,styleFor(motion).mood);
  }
  assert.ok(cardOf(motion+':'+SIGNATURE[motion]));
  assert.ok(dance('me',47,'slip').mistake);
}
console.log(motions.length+' motion sets × '+voices.length+' voice sets, drafts, old careers and stats OK');
