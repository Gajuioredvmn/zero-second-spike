// Metres, at full health. Keep the displayed contact height and the
// launch planner on the same curve, without rounding a stat twice.
import { G } from './config.js';
export const riseBy=jump=>.70+(.99-.70)*jump;
export const blockBy=(jump,blk)=>.54+(.74-.54)*jump+.07*blk;
export const contactHeight=(p,serve=false)=>p.reach+p.jumpH*(serve?.97:.965)-.05;
export const toBall=height=>Math.sqrt(2*height/G)*.93;

export function measure(d,up={}){
  const jump=Math.min(1.2,d.jump+(up.jump||0)),blk=Math.min(1.2,d.blk+(up.blk||0));
  const p={reach:d.h*1.165,jumpH:riseBy(jump)};
  return {rise:p.jumpH,spike:contactHeight(p),serve:contactHeight(p,true),
    block:p.reach+blockBy(jump,blk),ms:toBall(p.jumpH)*1000};
}
export function jumpGain(jump,by){
  const from=riseBy(jump),to=Math.min(jump+by,1.2);
  if(to<=jump)return '彈跳已達上限';
  const cm=100*(riseBy(to)-from)*.965;
  return '扣球打點約 +'+cm.toFixed(1)+' 公分，攔網約 +'+((to-jump)*20).toFixed(1)+' 公分';
}
