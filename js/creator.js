// The first page, the page where the player makes her own player, and the page where she signs for a team. All three are played out in the town itself, in front of the hall: what one chooses is there at once.
import { PLAYERS, TEAMS } from './config.js';
import { SKINS, HAIRS, EYES, BANDS, STYLES, FACES, SPOTS, NATURES, CLUBS, fresh, dice, dress, randomName } from './career.js';
import { cleanEdit } from './sculpt.js';
import { face } from './faces.js';

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const BUILD = ['纖細', '標準', '結實'], TABS = [['face', '長相'], ['hair', '頭髮'], ['body', '身材'], ['play', '打法'], ['name', '名字']];
const BARS = [['pow', '力量'], ['jump', '彈跳'], ['spd', '速度'], ['rec', '接球'], ['blk', '攔網'], ['srv', '發球']];

export function readDraft(base,raw) {
  const copy={...base,sculpt:cleanEdit(raw.sculpt)};
  const sizes={skin:SKINS.length,hair:HAIRS.length,eye:EYES.length,band:BANDS.length,
    style:STYLES.length,face:FACES.length,nature:NATURES.length,build:3};
  for(const k in sizes) if(Number.isInteger(raw[k]) && raw[k]>=0 && raw[k]<sizes[k])copy[k]=raw[k];
  if(Number.isInteger(raw.h) && raw.h>=158 && raw.h<=192)copy.h=raw.h;
  if(Number.isInteger(raw.no) && raw.no>=1 && raw.no<=20)copy.no=raw.no;
  if(typeof raw.spot==='string' && Object.hasOwn(SPOTS,raw.spot))copy.spot=raw.spot;
  if(typeof raw.name==='string')copy.name=raw.name.replace(/[\s<>&"']/g,'').slice(0,4)||base.name;
  return copy;
}

export class Creator {
  // io: { $, snd, show, world(), remake(team), done(me), back }
  constructor(io) { this.io = io; }
  open(me) { this.me = { ...fresh(), ...(me || {}) }; this.tab = 'face'; dress(this.me); this.io.show('make'); this.draw(); this.look(); this.fit(); }
  // the body is made anew; quick changes in a row only make the last one
  fit() { clearTimeout(this.ft); dress(this.me); this.ft = setTimeout(async () => { if (this.busy) { this.again = 1; return; } this.busy = 1; try { await this.io.remake(this.team || 'gale'); } finally { this.busy = 0; if (this.again) { this.again = 0; this.fit(); } } }, 60); }
  look() { this.io.world().view = this.stage === 'team' ? 'team' : this.tab === 'face' || this.tab === 'hair' ? 'face' : 'make'; }
  set(k, v) {
    const tone = { eye:'eyeTone', hair:'hairTone', skin:'skinTone' }[k];
    if (tone && this.me.sculpt?.[tone]) {
      this.me.sculpt = { ...this.me.sculpt };
      delete this.me.sculpt[tone];
    } else if (this.me[k] === v) return;
    this.me[k] = v; this.io.snd.tap(); this.fit(); this.draw(1); }
  draw(keep) {
    const { $, snd } = this.io, R = $('make'), old = R.querySelector('.mkB')?.scrollTop || 0, me = this.me; this.stage = 'make'; const top = el('div', 'mkT'); top.append(el('h2', '', '創造球員')); const dc = el('button', 'mkD', '隨機'); dc.onclick = () => { snd.card(.7); this.me = dice(this.me); delete this.me.sculpt; this.fit(); this.draw(1); }; top.append(dc);
    const P = el('div', 'mkP'), tabs = el('div', 'mkS'); for (const [id, n] of TABS) { const b = el('button', this.tab === id ? 'on' : '', n); b.onclick = () => { if (this.tab === id) return; this.tab = id; snd.card(.5); this.look(); this.draw(); }; tabs.append(b); } const B = el('div', 'mkB'); P.append(tabs, B);
    const h = t => B.append(el('h4', '', t)), dots = (k, L, f) => { const r = el('div', 'mkC'); L.forEach((c, i) => { const b = el('button', me[k] === i && !me.sculpt?.[k+'Tone'] ? 'on' : ''); b.style.background = f(c); b.setAttribute('aria-label', String(i + 1)); b.onclick = () => this.set(k, i); r.append(b); }); B.append(r); }, heads = (k, L) => { const r = el('div', 'mkF'); L.forEach(([q, n], i) => { const b = el('button', me[k] === i ? 'on' : ''); b.append(face(q), el('small', '', n)); b.onclick = () => this.set(k, i); r.append(b); }); B.append(r); };
    if (this.tab === 'face' || this.tab === 'body') {
      const body=this.tab==='body', b=el('button','mkFine',body?'調整胸型和球衣支撐':'捏臉和配色');
      b.onclick=()=>{ snd.tap(); this.io.studio(body?'kit':'face'); };
      B.append(b);
    }
    if (this.tab === 'face') { h('五官'); heads('face', FACES); h('眼睛'); dots('eye', EYES, c => `radial-gradient(circle at 50% 62%,${c[2]} 0 18%,${c[1]} 19% 52%,${c[0]} 53%)`); h('膚色'); dots('skin', SKINS, c => c); }
    if (this.tab === 'hair') { h('髮型'); heads('style', STYLES); h('髮色'); dots('hair', HAIRS, c => `linear-gradient(140deg,${c[2]} 0 16%,${c[1]} 17% 56%,${c[0]} 57%)`); h('髮圈'); dots('band', BANDS, c => c); }
    if (this.tab === 'body') { h('身高'); const r = el('div', 'mkR'), i = el('input'), v = el('b', '', me.h + ' 公分'); Object.assign(i, { type: 'range', min: 158, max: 192, value: me.h }); i.oninput = () => { me.h = +i.value; v.textContent = me.h + ' 公分'; }; i.onchange = () => { this.fit(); this.draw(1); }; r.append(i, v); B.append(r); h('體格'); const s = el('div', 'mkG'); BUILD.forEach((n, j) => { const b = el('button', me.build === j ? 'on' : '', n); b.onclick = () => this.set('build', j); s.append(b); }); B.append(s, this.bars()); }
    if (this.tab === 'play') { h('位置'); const s = el('div', 'mkL'); for (const k in SPOTS) { const S = SPOTS[k], b = el('button', me.spot === k ? 'on' : ''); b.append(el('b', '', S.n), el('small', '', S.t)); b.onclick = () => this.set('spot', k); s.append(b); } B.append(s, this.bars()); h('個性'); const n = el('div', 'mkL two'); NATURES.forEach(([, a, t], i) => { const b = el('button', me.nature === i ? 'on' : ''); b.append(el('b', '', a), el('small', '', t)); b.onclick = () => this.set('nature', i); n.append(b); }); B.append(n); }
    if (this.tab === 'name') { h('名字'); const r = el('div', 'mkN'), i = el('input'); Object.assign(i, { type: 'text', maxLength: 4, value: me.name, autocomplete: 'off', enterKeyHint: 'done' }); i.setAttribute('aria-label', '名字'); i.onchange = () => { me.name = i.value.replace(/[\s<>&"']/g, '').slice(0, 4) || randomName(); i.value = me.name; this.fit(); }; const d = el('button', '', '換一個'); d.onclick = () => { snd.tap(); me.name = i.value = randomName(); this.fit(); }; r.append(i, d); B.append(r); h('背號'); const g = el('div', 'mkO'); for (let n = 1; n <= 20; n++) { const b = el('button', me.no === n ? 'on' : '', n); b.onclick = () => this.set('no', n); g.append(b); } B.append(g); }
    const F = el('div', 'mkE'), b0 = el('button', 'go alt', '返回'), b1 = el('button', 'go', '選球隊'); b0.onclick = () => { snd.tap(); this.io.back(); }; b1.onclick = () => { document.activeElement?.blur?.(); snd.go(); this.teams(); }; F.append(b0, b1); P.append(F); R.className = 'scr'; R.replaceChildren(top, P); if (keep) B.scrollTop = old;
  }
  bars() { const p = PLAYERS.me, W = el('div', 'mkQ'); for (const [k, n] of BARS) { const r = el('span'), i = el('i'); i.style.width = Math.round(p[k] * 100) + '%'; const w = el('u'); w.append(i); r.append(el('small', '', n), w); W.append(r); } return W; }

  // ---------- which team ----------
  teams() {
    const { $, snd } = this.io, R = $('make'), ids = Object.keys(CLUBS); this.stage = 'team'; this.i = this.i || 0; this.look(); const draw = first => {
      const id = ids[this.i], T = TEAMS[id], [t, w, n] = CLUBS[id]; if (this.team !== id) { this.team = id; this.fit(); } R.className = 'scr tm'; R.style.setProperty('--c', T.col.main); R.style.setProperty('--a', T.col.acc); const top = el('div', 'mkT'); top.append(el('h2', '', '加入球隊'));
      const P = el('div', 'mkP'), hd = el('div', 'tmH'); for (const s of [-1, 1]) { const b = el('button', 'ar', s < 0 ? '◀' : '▶'); b.setAttribute('aria-label', s < 0 ? '上一隊' : '下一隊'); b.onclick = () => { this.i = (this.i + s + ids.length) % ids.length; snd.whoosh?.(.5); draw(); }; hd.append(b); } hd.insertBefore(el('h3', '', T.name), hd.lastChild); P.append(hd, el('p', 'tmG', t), el('p', 'ds', w));
      const s = el('div', 'st'); s.append(el('small', '', '戰力')); for (let i = 0; i < 5; i++) s.append(el('i', i < n ? 'on' : '')); P.append(s); const f = el('div', 'fs'), S = SPOTS[this.me.spot].i; [...T.six, T.libero].forEach((k, i) => { const c = el('span'); if (i === S) { c.className = 'me'; c.append(el('i', 'q', '我'), el('b', '', this.me.name)); } else c.append(face(k), el('b', '', PLAYERS[k].name)); f.append(c); }); P.append(f);
      const F = el('div', 'mkE'), b0 = el('button', 'go alt', '改長相'), b1 = el('button', 'go', '加入這一隊'); b0.onclick = () => { snd.tap(); this.team = 'gale'; this.fit(); this.draw(); this.look(); }; b1.onclick = () => { snd.stamp?.(4); this.me.team = id; this.io.done({ ...this.me }); }; F.append(b0, b1); P.append(F); R.replaceChildren(top, P); if (!first) { P.classList.remove('sl'); void P.offsetWidth; P.classList.add('sl'); }
    }; draw(1);
  }
}
