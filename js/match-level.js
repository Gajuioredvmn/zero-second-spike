// An invitation sets the opponent's level once. Improving the player
// never raises that opponent. No score or outcome ever enters this file.
import {RIVALS} from './config.js';
export const MAX_RANK=99;
const limit=(n,a,b)=>Math.min(b,Math.max(a,n));
export const chapters=[1,15,29,43,57,71,85];
export function difficulty(lv,target){
  const delta=lv-target;
  const scale=limit(delta/7,-1,1);
  const edge=Math.round((scale<0?.076:.064)*scale*1000)/1000;
  return {lv,target,delta,scale,edge,grace:1+(scale<0?.40:.36)*scale,
    word:delta<=-6?'越級挑戰':delta< -1?'強敵':delta<=1?'勢均力敵':delta<6?'佔上風':'優勢明顯'};
}
export function recommended(id,o={},ch=0){
  if(o.duel)return o.duel.target;
  const start=chapters[limit(ch,0,6)],i=Math.max(0,RIVALS.indexOf(id));
  if(o.street){
    const s=o.street;
    return limit(s.levelGoal??(start+(s.role==='gate'?1:s.role==='foe'?10:2+3*(s.step||0))),1,97);
  }
  if(o.fixture)return limit(3+14*((o.season||1)-1)+Math.floor(.55*(o.round||0))+i+(o.final?3:0),1,97);
  if(o.defend)return limit(91+i,1,98);
  if(o.saga)return limit(start+12,1,97);
  return 2+i*13;
}
export const levelLabel=d=>'Lv.'+d.lv+' 對 Lv.'+d.target+'　'+d.word;
export function encounter(growth,id,o,ch){
  if(o.drill||o.demo)return null;
  return difficulty(growth.at('me').lv,recommended(id,o,ch));
}
export function rivalBoost(old,d){
  if(!d)return old;
  const extra={...old};
  for(const k of ['pow','jump','rec','spd','blk','srv'])extra[k]=(extra[k]||0)-d.edge;
  return extra;
}
export function rivalRead(a,d){
  if(!d)return a;
  const v=d.scale;
  return {...a,time:a.time*(1+.28*v),read:a.read+.036*v,blkTime:a.blkTime*(1+.36*v),
    smart:limit(a.smart-.15*v,.12,.99),rec:limit(a.rec-.095*v,.42,.975),
    aim:limit(a.aim-.13*v,.08,.98),adapt:limit(a.adapt-.11*v,.08,1),
    pow:a.pow*(1-.042*v),move:a.move*(1-.052*v)};
}
export function timingWindows(w,d){
  return d?{p:w.p*d.grace,g:w.g*d.grace}:w;
}
