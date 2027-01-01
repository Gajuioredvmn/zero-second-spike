import assert from 'node:assert/strict';
import { PARTS, BASE, LABEL, lookCode, applyLook, fromSeed, parseLookCode, appearance, rollLook, readLook, editGroup } from '../js/appearance.js';
import { readDraft } from '../js/creator.js';
import { fresh, features, dress, dressLook } from '../js/career.js';
import { lookOf, PLAYERS } from '../js/looks.js';
import { GROUPS, PALETTE } from '../js/sculpt.js';

const fields=PARTS.flatMap(([, ,s])=>s).sort();
assert.deepEqual(fields,GROUPS.slice(0,-1).flatMap(q=>q[2].map(v=>v[0])).sort());
assert(fields.every(k=>LABEL.get(k)));
assert.equal(new Set(fields).size,fields.length);
const legacy={...fresh(),team:'iron',h:166,no:12,name:'曾芷安',spot:'O',nature:5,
  sculpt:{size:19,softness:-9,w:88,chin:-23}};
dress(legacy);
const player=structuredClone(PLAYERS.me);
const check=a=>{
  const code=lookCode(a);
  assert.deepEqual(parseLookCode(code),appearance(a));
  const other=applyLook(legacy,readLook(' '+code+'\n'));
  assert.equal(lookCode(other),code);
  assert.equal(lookCode(readDraft(legacy,other)),code);
  for(const key of ['team','spot','name','h','build','no','nature'])assert.equal(other[key],legacy[key]);
  assert.equal(other.sculpt.size,19);assert.equal(other.sculpt.softness,-9);
  dressLook(other);assert.deepEqual(PLAYERS.me,player);
  for(const [k,n] of Object.entries(lookOf('me').shape)){
    if(typeof n==='number')assert(Number.isFinite(n),k+' invalid for '+code);
  }
  assert(!parseLookCode(code.slice(0,-2)));
  assert(!parseLookCode(code+'aa'));
};
check(legacy);
for(let i=0;i<BASE.face;i++){
  for(let j=0;j<BASE.face;j++){
    const t=1+(i+j*31)%100;
    const a={...legacy,face:i,style:j,parts:{eyes:[j,t],brows:[j,t],nose:[j,t],mouth:[j,t]}};
    const b=features(a);
    for(const [k,n] of Object.entries(b))if(typeof n==='number')assert(Number.isFinite(n),k+' '+i+' '+j);
  }
}
for(let i=0;i<1000;i++){
  const a=fromSeed(i*1000003);check(a);assert.deepEqual(readLook(String(i*1000003)),a);
  const z=rollLook(a,1315,{eyes:true,brows:true,hair:true});
  assert.equal(features(z).eye,features(a).eye);assert.equal(features(z).brow,features(a).brow);
  assert.equal(z.style,a.style);assert.equal(z.sculpt.hairHue,a.sculpt.hairHue);
}
for(let i=0;i<BASE.style;i++){
  for(const v of [-100,100]){
    const a={...legacy,face:i,style:i,sculpt:Object.fromEntries(fields.map(k=>[k,PALETTE[k]?.length||v]))};
    check(a);
    const b=editGroup(a,'eyes',(i+1)%BASE.face);
    assert.equal(features(b).eye,features({...a,face:(i+1)%BASE.face}).eye);
    assert.deepEqual(features(editGroup(b,'eyes',0,0)),features(a));
  }
}
for(const bad of [null, 9, false, '-1', '', '1.2','1234567890','<script>','VC1-qw!12','VC1-'.padEnd(221,'A'),'VC1-0000000000000000000','0x22'])assert.equal(readLook(bad),null);
console.log('Appearance OK:',BASE,fields.length,'controls, 1000 seeds, all face pairs, signed player identity and kit preserved');

