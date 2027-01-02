// The first page: she stands there herself, with her team behind her, and one button that goes on with the story.
import { PLAYERS, TEAMS } from './config.js';

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
export class Home {
  // io: { $, snd, me(), saga(), open: { go, fresh, how, sound }, on() }
  constructor(io) { this.io = io; const L = io.$('logo'); L.querySelector('.up').after(Object.assign(L.querySelector('.up').cloneNode(true), { className: 'lo' })); L.querySelector('.lo').setAttribute('aria-hidden', 'true'); }
  // three slanted bars rush across; the page behind them changes while they cover it
  wipe(f) {
    const W = this.io.$('wipe'); if (this.wiping) return f(); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return f(); this.wiping = 1; this.io.snd.whoosh(.5); W.classList.add('on'); const L = [...W.children]; L.forEach((e, i) => e.animate([{ transform: 'translateX(-140%) skewX(-14deg)' }, { transform: 'translateX(0) skewX(-14deg)', offset: .46 }, { transform: 'translateX(0) skewX(-14deg)', offset: .56 }, { transform: 'translateX(140%) skewX(-14deg)' }], { duration: 470, delay: i * 42, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'both' }));
    setTimeout(() => { try { f(); } finally { this.wiping = 0; } }, 262); clearTimeout(this.wt); this.wt = setTimeout(() => W.classList.remove('on'), 640);
  }
  show() {
    const { $, snd, open } = this.io, me = this.io.me(), box = $('hm'), q = me && this.io.saga(); box.replaceChildren(); const go = (f, s = 'go') => () => { snd.start(); snd[s]?.(); f(); };
    if (me) {
      const c=el('div','hmN'), who=el('div','hmWho'), grade=el('div','hmGrade'), bar=el('div','hmXp');
      bar.style.setProperty('--xp',(100*q.xp)+'%');
      grade.append(el('strong','',q.overall),el('span','','總評'));
      who.append(el('h3','',me.name),el('small','',TEAMS.gale.name+'　'+PLAYERS.me.pos),bar);
      c.append(el('b','',me.no),who,grade); box.append(c);
    }
    const b=el('button','hmG'), head=el('b','',me?'繼續生涯':'開始生涯');
    if(me)head.append(el('span','hmLevel','LV. '+q.lv+'　'+q.role));
    b.append(head,el('small','',me?'聯盟第 '+q.rank+' 名　'+q.target:'創造自己的球員，選一隊加入'));
    b.onclick=go(()=>this.wipe(open.go)); box.append(b);
    const r = el('div', 'hmR'), add = (t, f) => { const b = el('button', '', t); b.onclick = go(f, 'tap'); r.append(b); return b; }; add('怎麼玩', open.how); const s = add(this.io.on() ? '聲音：開' : '聲音：關', () => { open.sound(); s.textContent = this.io.on() ? '聲音：開' : '聲音：關'; });
    add('球員造型',open.roster).id='bRosterEdit';
    if (me) add('重新開始', () => { box.replaceChildren(); const d = el('div', 'hmA'); d.append(el('p', '', `要從頭創造新的球員嗎？${me.name}的紀錄會消失。`)); const y = el('button', 'go', '重新開始'), n = el('button', 'go alt', '不要'), w = el('div'); y.onclick = go(open.fresh); n.onclick = go(() => this.show(), 'tap'); w.append(n, y); d.append(w); box.append(d); }); box.append(r);
  }
  star() {}
}
