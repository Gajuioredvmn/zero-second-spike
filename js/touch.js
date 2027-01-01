// The button and the words around it: four for where the ball goes, three more for what a player has learned (x, y: a command of her own, z: a play for two). The button says what is asked for right now and fills up until the ball is there; the words say where it can go.
// A tap anywhere on the glass counts as the button. Whoever slides after the tap has chosen a word that way.
import { OPTION_NAME } from './config.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, SLIDE = 24, KEYS = ['l', 'r', 'u', 'd', 'x', 'y', 'z'], TURN = 2 * Math.PI * 57;

// the first few times she is told in words; the very first time the world waits for the tap
const LESSON = {
  sv0: '點一下拋球，或按住蓄力',
  sv: '圈亮時點一下，蓄力就放開',
  recv: '圈亮再接，重球按住更穩',
  set: '圈亮時點名字，或點中間給舉球員選',
  hit: '圈亮時點扣，或按住蓄力再放開',
  cover: '她會打哪邊？點那邊去守！',
  own: '這是她自己的招式，點下去就用！',
  duo: '兩個人的合體技，點下去！',
};
const TIMES = 3;

export class Touch {
  constructor({ $, save }) {
    this.$ = $; this.save = save; this.ids = new Map(); this.el = $('btns'); this.act = $('act'); this.word = this.act.querySelector('span'); this.ring = this.act.querySelector('.rg .c'); this.ring.setAttribute('stroke-dasharray', TURN); this.tag = {};
    for (const k of KEYS) { const e = this.tag[k] = document.createElement('div'); e.className = 'tg ' + k; e.hidden = true; e.append(document.createElement('b'), document.createElement('small')); this.el.append(e); }
    this.load=this.el.querySelector('.load');
    this.power=this.load.querySelector('b');
    this.coach = $('coach'); this.key = ''; this.now = null;
  }
  // ---------- the glass ----------
  // which word was touched (null: none, that is the button)
  at(e) {
    let best = null; for (const k of KEYS) { const t = this.tag[k]; if (t.hidden || this.M?.[k]?.[2]) continue; const r = t.getBoundingClientRect(), dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom), d = Math.hypot(dx, dy); if (d < 14 && (!best || d < best[0])) best = [d, k]; }
    return best && best[1];
  }
  onAct(e) { const r = this.act.getBoundingClientRect(); return Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width * .75; }
  start(id, x, y, way) { this.ids.set(id, { x, y, way }); this.press(way); }
  press(way) { if (way === 'z') this.know('duo'); else if (way === 'x' || way === 'y') this.know('own'); const e = way && this.tag[way] || this.act; e.classList.remove('dn'); void e.offsetWidth; e.classList.add('dn'); setTimeout(() => e.classList.remove('dn'), 130); }
  move(id, x, y) {
    const f=this.ids.get(id);
    if (!f || typeof f.way==='object' && f.way) return null;
    const dx=x-f.x, dy=y-f.y;
    if (Math.hypot(dx,dy)<SLIDE) return null;
    const k=Math.abs(dx)>Math.abs(dy) ? dx<0?'l':'r' : dy<0?'u':'d';
    if (k===f.way || !this.M?.[k] || this.M[k][2]) return null;
    f.way=k; this.press(k); return k;
  }
  end(id) { return this.ids.delete(id); }

  // ---------- what the four words mean at this moment: [word, small word, not possible, seen through] ----------
  menu(m) {
    if (!m || m.over || m.state === 'point' || m.state === 'timeout' || m.state === 'done') return null; const bt = m.beat && !m.beat.done ? m.beat : null, h = m.hit && !m.hit.swung && m.isHuman(m.hit.p.team) ? m.hit : null, D = m.drill?.kind;
    if (m.isHuman(m.serving) && m.state === 'serveWait') { const c = m.command(m.server, 'serve'); return { id: 'sv0', act: '發', d: D ? null : ['飄球', '比較穩'], x: c && !D ? [c.n, m.server.d.name] : null }; }
    if (h?.opt === 'SV') return { id: 'sv', act: '發', l: ['左'], r: ['右'], u: ['深'], d: ['淺'] };
    if (bt?.kind === 'recv') { const p = m.dig?.b?.p, c = p && m.command(p, 'recv'); return { id: 'recv', act: '接', x: c ? [c.n, p.d.name] : null }; }
    if (bt?.kind === 'set') { const O = m.setPlan?.opt || {}, f = k => O[k] && !O[k].p.ghost ? [OPTION_NAME[k], O[k].p.d.name, !O[k].ok, m.guess?.k === k && m.opt.level !== 'hard' && !D] : null; const F = D ? {} : m.offers(); return { id: 'set', act: '托', l: f('L'), u: f('Q'), r: f('R'), d: f('P'), x: F.x ? [F.x.n, O.Q?.p.d.name] : null, y: F.y ? [F.y.n, m.setPlan.S.d.name] : null, z: F.z ? [F.z.n, `${F.z.a.d.name}+${F.z.b.d.name}`] : null }; }
    if (h && D !== 'set') { const w = Math.abs(h.pc.x) > 1.7, left = h.pc.x < 0; return { id: 'hit', act: m.ready() ? '魂' : '扣', l: [w ? left ? '直線' : '斜線' : '左邊'], r: [w ? left ? '斜線' : '直線' : '右邊'], u: ['打手出界'], d: ['輕吊'], x: D ? null : (c => c && [c.n, h.p.d.name])(m.command(h.p, 'hit')) }; }
    if (m.cv && D !== 'dig') return { id: 'cv', act: '攔', l: ['守左邊'], r: ['守右邊'], x: (p => p && [m.command(p, 'block').n, p.d.name])(m.lidBy()) };
    return null;
  }
  // the word a friend would whisper: always on the easy level, for the first few balls on the normal one
  hint(m, M) {
    const D = m.drill?.kind; if (D === 'set') return M.id === 'set' ? { L: 'l', R: 'r', Q: 'u', P: 'd' }[m.setPlan?.want] : '';
    if (M.id === 'set') { const k = { L: 'l', R: 'r', Q: 'u', P: 'd' }[m.setPlan?.suggested]; return M[k] && !M[k][2] ? k : ''; }
    const h = m.hit; if (M.id === 'cv' && h && !m.isHuman(h.p.team)) { if (this.fh !== h) { this.fh = h; this.fs = Math.random() < (m.opt.up?.film || 0); } } else this.fs = false; /* whoever has watched her on film knows her shoulders */ if (!this.fs && (m.opt.level === 'hard' || m.opt.level === 'normal' && !(m.lesson?.n < 3))) return '';
    if (M.id === 'cv' && h && !m.isHuman(h.p.team) && h.p.air && m.t - h.p.air.t0 > .05) { const y = h.p.act.dirYaw || 0; return Math.abs(y) < .07 ? '' : y < 0 ? 'l' : 'r'; }
    if (M.id === 'hit' && h) {
      if (m.street?.G.way) return m.street.G.way; // the task of this street match says how
      const F = this.open; if (F?.h === h && m.t - F.t < .08) return F.k; const D_ = m.court(1).filter(p => p.act.k !== 'blk' && !p.air), c = ['l', 'r'].map(k => { const x = k === 'l' ? -1 : 1, w = m.shotAt(h, { x, y: 0 }); return [m.blockedAt(1, h, w) + (F?.h === h && F.k === k ? -.12 : 0) - .03 * Math.min(4, ...D_.map(p => Math.hypot(p.x - w.x, p.z - w.z))), k]; }).sort((a, b) => a[0] - b[0]);
      const near = D_.some(p => Math.abs(p.z) < 3.4 && Math.abs(p.x - h.pc.x) < 2.6), k = c[0][0] < .3 ? c[0][1] : near ? 'u' : 'd'; this.open = { h, t: m.t, k }; return k;
    }
    return '';
  }

  // ---------- words for the first few touches ----------
  lesson(m) {
    if (m.drill) return null; const S = this.save.d.taps = this.save.d.taps || {}, bt = m.beat && !m.beat.done ? m.beat : null, h = m.hit; let k = '';
    if (m.isHuman(m.serving) && m.state === 'serveWait') k = 'sv0'; else if (h?.opt === 'SV' && !h.swung && m.isHuman(h.p.team)) k = h.float ? '' : 'sv'; else if (m.cv && h && !m.isHuman(h.p.team)) k = 'cover'; else if (bt && !bt.out && (bt.kind === 'recv' || bt.kind === 'set')) k = bt.kind; else if (h && !h.swung && m.isHuman(h.p.team)) k = 'hit'; if (this.M?.z && (S.duo || 0) < 2) k = 'duo'; else if ((this.M?.x || this.M?.y) && (S.own || 0) < 2) k = 'own';
    const n = S[k] || 0; if (!k || n >= TIMES) return null; return { k, n, first: n < 1 && !['cover', 'sv0', 'own', 'duo'].includes(k) };
  }
  learnt(beat, m) { if (m.drill) return; const k = beat === 'hit' ? m.attackInfo?.serve || m.hit?.opt === 'SV' ? 'sv' : 'hit' : beat; this.know(k); }
  know(k) { const S = this.save.d.taps = this.save.d.taps || {}; if (LESSON[k] && (S[k] || 0) < TIMES) { S[k] = (S[k] || 0) + 1; this.save.put(); } }

  // ---------- once per frame ----------
  tick(m, quiet) {
    if (!m) return; if (this.m !== m) { this.m = m; this.key = null; this.open = null; } const M = this.M = quiet ? null : this.menu(m), bt = M && m.beat && !m.beat.done ? m.beat : null, C = this.act.classList, skip = !quiet && m.state === 'point' && m.rt - m.stR > .9 && !m.hold; m.lesson = !quiet && M ? this.lesson(m) : null;
    const key = !M ? skip ? 'skip' : '' : M.id + KEYS.map(k => M[k] ? M[k].join('') : '').join('|') + M.act;
    if (key !== this.key) { this.key = key; this.word.textContent = M ? M.act : skip ? '快轉' : ''; C.toggle('small', skip); C.toggle('off', !M && !skip); C.toggle('gold', !!M && M.act === '魂'); C.toggle('wall', M?.id === 'cv'); this.act.dataset.n = M?.id || '';
      for (const k of KEYS) { const e = this.tag[k], q = M?.[k]; e.hidden = !q; e.classList.remove('sel', 'best'); if (q) { e.firstChild.textContent = q[0]; e.lastChild.textContent = q[1] || ''; e.classList.toggle('no', !!q[2]); e.classList.toggle('seen', !!q[3]); } } this.sel = this.best = ''; }
    const A = M ? m.aimNow() : null, sel = A?.duo ? 'z' : A?.cmd ? A.cmd === 2 ? 'y' : 'x' : !A || A.pt || Math.hypot(A.x, A.y) < .38 ? '' : Math.abs(A.x) >= Math.abs(A.y) ? A.x < 0 ? 'l' : 'r' : A.y > 0 ? 'u' : 'd'; if (sel !== this.sel) { this.sel = sel; for (const k of KEYS) this.tag[k].classList.toggle('sel', k === sel); }
    const best = M && !bt?.whiff && !m.hit?.aimLocked ? this.hint(m, M) : ''; if (best !== this.best) { this.best = best; for (const k of KEYS) this.tag[k].classList.toggle('best', k === best); }
    // The displayed opening and input share one clock, including the
    // teaching pause and the narrower interval of a floating serve.
    const L_=m.lesson, play=bt && ['recv','set','hit','block'].includes(bt.kind);
    const done=!!(bt?.whiff || (bt?.rel && !bt.rel.tap));
    const now=!!(M?.id==='sv0' || (play && !done && m.inRing(bt)));
    const remaining=play ? -m.inputError(bt)-m.ringLead(bt) : 9;
    const q=play && !done ? clamp(1-remaining/.83,0,1) : 0;
    if(q!==this.u){
      this.u=q;
      this.ring.setAttribute('stroke-dashoffset',TURN*(1-q));
      this.ring.style.opacity=q?1:0;
    }
    C.toggle('now',now); C.toggle('done',done);
    const attack=M && (M.id==='sv'||M.id==='hit');
    const heavy=M?.id==='recv' && bt?.hard && !bt.out;
    const load=attack ? bt?.load||0 : heavy ? bt.bracing||0 : 0;
    const charging=!done && (attack||heavy) && m.ownsBeat(m.press,bt) && !m.press.rel;
    const lock=attack && m.hit?.aimLocked;
    let label='';
    if(charging || (!done && !bt?.whiff && (heavy || (attack && bt && !now)))){
      const lane=attack && m.hit.opt!=='SV' ? m.shot(m.hit,A).k : '';
      label=heavy ? (load>=1?'穩住':charging?'穩接':'按住接') :
        ['tip','fake','tool'].includes(lane) ? '' :
        now ? '放開' : lock ? '鎖定' : charging ? '蓄力' : '按住蓄力';
    }
    const kind=heavy?'brace':lock?'lock':'power';
    if(this.load.dataset.kind!==kind)this.load.dataset.kind=kind;
    if(this.power.textContent!==label){
      this.power.textContent=label;
      this.load.hidden=!label;
    }
    if(load!==this.value){
      this.value=load;
      this.load.style.setProperty('--amount',Math.round(100*load)+'%');
    }
    C.toggle('pressing',!!charging);
    C.toggle('whiff',!!bt?.whiff);
    const k_ = L_?.k, t = k_ ? LESSON[k_] : ''; if (this.ct !== t) { this.ct = t; const e = this.coach; e.lastElementChild.textContent = t; e.classList.toggle('hide', !t); if (t) { e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); } } this.coach.classList.toggle('now', now);
  }
  hide() { this.ids.clear(); this.load.hidden=true; this.power.textContent=''; this.act.classList.remove('now','done','pressing','whiff'); this.key = null; this.ct = ''; this.M = null; this.coach.classList.add('hide'); for (const k of KEYS) this.tag[k].hidden = true; this.act.classList.add('off'); this.word.textContent = ''; }
}
