// How well the setter and each of the others know each other. It grows with every point they make together and is kept from match to match.
import { HEARTS, PLAYERS } from './config.js';
export const levelOf = n => HEARTS.filter(q => n >= q).length;
export class Bond {
  constructor(save) { this.s = save; this.d = save.d.bond = save.d.bond || {}; }
  get levels() { const o = {}; for (const k in this.d) o[k] = levelOf(this.d[k]); return o; }
  lv(k) { return levelOf(this.d[k] || 0); }
  // how far to the next heart, 0..1
  part(k) { const n = this.d[k] || 0, l = levelOf(n); return l >= HEARTS.length ? 1 : (n - (HEARTS[l - 1] || 0)) / (HEARTS[l] - (HEARTS[l - 1] || 0)); }
  add(k, n) { const a = this.lv(k); this.d[k] = Math.min(HEARTS[HEARTS.length - 1] + 40, (this.d[k] || 0) + n); const b = this.lv(k); this.s.put(); return b > a ? b : 0; }
}
export const GIFT = ['', '托給她的球更快、更準', '解鎖合擊：點她的名字，時機完美就發動', '跟她得分，一球入魂集得更快'];
export const GIFT_L = ['', '她撲得更遠了', '貼地飛燕用過，還會留下一半的氣', '貼地飛燕用過，還會留下大半的氣'];
export const HEART = (n, max = 3) => '<i class="hr">' + '♥'.repeat(n) + '</i><i class="hr no">' + '♥'.repeat(max - n) + '</i>';
export const nameOf = k => PLAYERS[k].name;
