// Check the decoded hands used by the match, including mixed reactions.
import assert from 'node:assert/strict';
import { PLAYERS, TEAMS } from '../js/config.js';
import { SIGNATURE as ACTION } from '../js/arts.js';
import { SIGNATURE as CELEBRATION } from '../js/film.js';
import { MINE, PAIRS, WAITING, HABIT, cardOf } from '../js/own.js';
import { SERVE_ROUTINES } from '../js/serve-routines.js';
import { Animator } from '../js/anim.js';
import { LOOKS } from '../js/looks.js';

const hands = {
  1:['one'], 2:['two'], 3:['three'], 4:['four'], 5:['five'], 6:['shaka'],
  7:['five','two'], 8:['five','three'], 9:['five','four'],
  10:['one','ok'], 11:['one','one'], 12:['one','two'], 13:['one','three'],
  14:['one','four'], 15:['one','five'], 20:['two','ok']
};
const numbers = {
  ace:'four', quick:'seven', lefty:'nine', elegant:'eleven', tower:'twelve',
  libero:'two', xia:'eight8', han:'fifteen', tang:'tenten', i_goggle:'three',
  i_cannon:'eight', i_wall:'five', i_violet:'fifteen', i_giant:'thirteen',
  b_wave:'fourteen', b_violet:'six', b_cannon:'nine9', b_libero:'fivehigh',
  c_giant:'twenty', c_goggle:'seven7', c_libero:'three3'
};
const roster=Object.values(TEAMS).flatMap(t=>[...t.six,t.libero,...(t.bench||[])]);
assert.deepEqual(roster.sort(),Object.keys(PLAYERS).sort());
let own=0, mixed=0, replies=0;
for(const key of roster) {
  const {no,pos,lefty}=PLAYERS[key], options=HABIT[key];
  assert(options.every(n=>WAITING[n]),key);
  assert(options.includes(SERVE_ROUTINES[key].cue),key);
  if(options.includes('ponytail')) assert(['elegant','samurai','violet','t_wake','t_bank','f_dawn','f_glint'].includes(LOOKS[key].style),key);
  assert.equal(options.includes('twintails'),['twin','t_pearl','f_prism'].includes(LOOKS[key].style),key);
  const role={'自由球員':'recv','舉球':'set','攔中':'blk'}[pos] ||
    (['xia','f_dawn','f_glint'].includes(key)?'serve':key==='t_rill'?'recv':'hit');
  assert.equal(ACTION[key].play,role,key);
  assert(MINE[key].includes(key+':'+CELEBRATION[key]),key);
  const wanted=hands[no];
  const matches=([a,b])=> a===wanted[0] && (wanted.length===1 || b===wanted[1]);
  let count=0;
  if(numbers[key]) assert(MINE[key].includes(key+':'+numbers[key]),key);
  const idle=Object.assign(Object.create(Animator.prototype),{
    p:{key,on:true,d:PLAYERS[key]}, m:{state:'preServe'}, fidT:2
  });
  assert.equal(idle.fidget(()=>{},{},4,.02,0),false,key+' album idle');
  for(const id of [...MINE[key],...PAIRS[key]]) {
    if(id.includes(':')) assert.equal(id.split(':')[0],key,id);
    if(id.includes('~')) mixed++; else own++;
    const J=cardOf(id);
    assert(J && J.T>0,id);
    let a,b;
    const track=J.k.map(([, ,o])=>{
      a=o.a?.[13]??a; b=o.b?.[13]??b;
      if(a==='shaka'||b==='shaka') assert.equal(no,6,id);
      const pair=lefty?[b,a]:[a,b];
      if(pair[0]==='five' && ['one','two','three','four'].includes(pair[1]))
        assert(matches(pair),id+' shows 5 + '+pair[1]);
      return pair;
    });
    if(numbers[key] && id===key+':'+numbers[key]) assert(track.some(matches),id);
    if(id.includes(':encore') && wanted && matches(track[2])) {
      if(no%10===0) assert.equal(J.k[2][2].b[7],-1,id+' hidden zero');
      count++;
    }
    if(id==='quick:encore13') assert.deepEqual(track[2],['five','two']);
  }
  if(wanted) assert(count>=12,key+' lost its number reply');
  replies+=count;
}
console.log(roster.length,'athletes,',own,'individual clips,',mixed,'combinations,',replies,'number replies');
