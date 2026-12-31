// What a clever team remembers of the other side, and what it makes of it. Everything in here could be seen from across the net: whom they set, where their balls come down,
// how well they take which serve, how their block leans. The buttons and the stick are never looked at. How much of it a team uses follows from how clever it is (smart) and how
// quickly it learns (adapt); a player who mixes her game is hard to read for any of them.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot, OPT = ['L', 'Q', 'R', 'P'], sum = o => { let s = 0; for (const k in o) s += o[k]; return s; };

export class Brain {
  constructor(m, i) {
    this.m = m; this.i = i; this.all = { L: 1, Q: 1, R: 1, P: 1 }; this.after = {}; this.when = { good: {}, poor: {}, long: {} }; this.last = null; this.n = 0;
    this.shots = [];
    this.reads = []; // Recent, visible digs, including the ones returned cleanly
    this.spots = []; // where their attacks came down, or would have
    this.touch = { near: [3, 2.4], far: [3, 1.8], left: [2, 1.5], right: [2, 1.5], short: [2, 1.5], deep: [2, 1.5] }; // how well they play a ball: [how many, how good]
    this.who = {}; this.mine = []; this.srv = []; this.row = [null, 0]; this.won = {}; this.lost = {}; this.said = {}; this.quiet = 3; this.focus = 0; this.fell = 1; this.met = 2.5;
  }
  get ai() { return this.m.teams[this.i].ai; }
  get smart() { return clamp(this.ai.smart + (this.focus > 0 ? .10 : 0), 0, 1); }
  get adapt() { return clamp(this.ai.adapt + (this.focus > 0 ? .20 : 0), 0, 1); }

  // ---- looking ----
  sawSet(k, q, cross) { // they have set: whom, after what kind of pass
    const A = this.all; for (const o in A) A[o] *= .92; if (A[k] === undefined) return; A[k] += 1; const s = this.when[q < .55 ? 'poor' : cross >= 3 ? 'long' : 'good']; for (const o in s) s[o] *= .88; s[k] = (s[k] || 0) + 1;
    if (this.last) { const f = this.after[this.last] = this.after[this.last] || {}; for (const o in f) f[o] *= .85; f[k] = (f[k] || 0) + 1; } this.last = k; this.n++;
  }
  sawBall(w, k, p, tip, lane) { this.spots.push({ x: w.x, z: Math.abs(w.z), k, p, tip: !!tip }); if (this.spots.length > 24) this.spots.shift(); if (lane) { this.shots.push({ lane, p, d: Math.sign(w.x) }); if (this.shots.length > 12) this.shots.shift(); } } // where one of their attacks was going
  // how their spikers like to finish: down the line, across, soft, or off the hands. The last ones count most, and this player's own twice.
  habit(p) { const o = { line: .7, cross: .7, tip: .5, tool: .5 }; let n = 2.4, w = 1; for (let i = this.shots.length - 1; i >= 0; i--) { const s = this.shots[i], v = w * (s.p === p ? 1.5 : 1); o[s.lane] = (o[s.lane] ?? .3) + v; n += v; w *= .78; } for (const k in o) o[k] /= n; return o; }
  laneGuess(p) { const o = this.habit(p), a = o.line, b = o.cross, m = this.shots.filter(s => s.p === p).slice(-2); return { k: a > b ? 'line' : 'cross', sure: clamp((Math.abs(a - b) - .06) * 2.2, 0, 1) * this.adapt, d: m.length && this.m.rng.chance(.5 + .4 * this.adapt) ? m[m.length - 1].d : 0 }; }
  awaits(k) { return clamp(((this.habit()[k] ?? 0) - .34) * 2.3, 0, 1) * this.adapt; } // how ready their back row is for that one by now
  sawTouch(p, v, far, x, z) { // how they took one of ours (v: 0 lost .. 1 perfect)
    this.reads.push({x,z,quality:v});
    if(this.reads.length>5)this.reads.shift();
    const put = k => { const t = this.touch[k]; t[0] = t[0] * .93 + 1; t[1] = t[1] * .93 + v; }; put(far ? 'far' : 'near'); if (Math.abs(x) > .8) put(x * (this.i ? 1 : -1) < 0 ? 'left' : 'right'); put(Math.abs(z) < 4.6 ? 'short' : 'deep');
    const w = this.who[p.key] = this.who[p.key] || [2, 1.5]; w[0] = w[0] * .94 + 1; w[1] = w[1] * .94 + v;
  }
  sawBlock(tip, right) { if (tip) { this.met = this.met * .88 + 1; this.fell = this.fell * .88 + (right ? 0 : 1); } }
  sawServe(st, v) { this.srv.push({ st, v }); if (this.srv.length > 8) this.srv.shift(); }
  result(k, won) { const o = won ? this.won : this.lost; for (const q in this.won) this.won[q] *= .93; for (const q in this.lost) this.lost[q] *= .93; o[k] = (o[k] || 0) + 1; }
  good(k) { const t = this.touch[k]; return t[1] / t[0]; }
  // they have played this team before: what it liked last time is where they start. share(): the same, to be kept
  recall(k) { for (const o of OPT) this.all[o] = .6 + (k[o] || 0) * 6; this.n = 4; this.quiet = 1; }
  share() { const S = sum(this.all), o = {}; for (const k of OPT) o[k] = +(this.all[k] / S).toFixed(3); return o; }
  // a break in the match: they have talked about something else, and part of what looked like a habit is gone
  forget(q = .5) { this.reads.length=0; this.shots.splice(0, Math.ceil(this.shots.length * (1 - q))); for (const o in this.all) this.all[o] = 1 + (this.all[o] - 1) * q; for (const S of [this.when, this.after]) for (const k in S) for (const o in S[k]) S[k][o] *= q; for (const o of [this.won, this.lost]) for (const k in o) o[k] *= q; this.n = Math.floor(this.n * q); this.spots.splice(0, Math.ceil(this.spots.length * (1 - q))); this.srv = []; this.row = [null, 0]; this.said = {}; this.quiet = this.m.rally + 2; this.focus = 0; }

  // ---- expecting ----
  expect(q, cross, opt) { // how likely each of their hitters is this time
    const s = this.when[q < .55 ? 'poor' : cross >= 3 ? 'long' : 'good'], f = this.after[this.last] || {}, S = sum(this.all), S2 = sum(s), S3 = sum(f), w2 = Math.min(1, S2 / 5) * .9, w3 = Math.min(1, S3 / 6) * .5, P = {}; let t = 0;
    for (const k of OPT) { if (opt && !opt[k]?.ok) { P[k] = 0; continue; } P[k] = this.all[k] / S + w2 * ((s[k] || 0) / (S2 || 1)) + w3 * ((f[k] || 0) / (S3 || 1)); t += P[k]; } for (const k of OPT) P[k] /= t || 1; return P;
  }
  // Before the set: who is it going to be? The surer they are, the more often the middle blocker leans that way, and everybody can see her do it.
  guess(pl) {
    if (this.n < 3) return null; const P = this.expect(pl.q, this.m.cross, pl.opt); let k = null, b = 0; for (const o of OPT) if (P[o] > b) { b = P[o]; k = o; } if (!k) return null;
    return this.m.rng.chance(clamp((b - .33) * 2.3, 0, 1) * (.25 + .75 * this.adapt)) ? { k, x: pl.opt[k].pc.x, sure: b } : null;
  }
  // how much they are waiting for a feather by now
  wary() { const S = this.spots.slice(-6); return S.length < 3 ? 0 : clamp((S.filter(s => s.tip).length / S.length - .28) / .45, 0, 1) * this.adapt; }
  // Two short shots from this hitter or route into the same pocket.
  // This is called at the set, before anyone has chosen the next shot.
  tipCover(k, hitter) {
    if (this.m.opt.drill || this.m.opt.level === 'easy' || !this.adapt) return;
    const recent = this.spots.slice(-6);
    let last;
    for (let j = recent.length - 1; j >= 0; --j) {
      const a = recent[j];
      if (a.k !== k && a.p !== hitter) continue;
      if (!a.tip || a.z > 4.25 || Math.abs(a.x) > 4.5) break;
      if (!last) {
        if (recent.length - j > 3) return;
        last = a;
      } else if (hyp(a.x - last.x, a.z - last.z) <= 1.9) {
        return { x: (this.i ? -1 : 1) * (.65 * last.x + .35 * a.x),
          z: clamp(.65 * last.z + .35 * a.z, 1.8, 3.8) };
      }
    }
  }
  // the back court does not stand where the book says but where this hitter's balls have been coming down. D: [player, to the right, from the net]
  shift(D, k, p) {
    const s = this.i ? -1 : 1, A = this.spots.filter(q => !q.tip && (q.k === k || q.p === p)).slice(-8), wary = this.wary(); let R = D; if (A.length >= 3) {
      const w = this.adapt * Math.min(1, A.length / 6) * .75, c = D.map(() => [0, 0, 0]); A.forEach((q, j) => { const a = .5 + .5 * j / A.length; let b = 0, bd = 1e9; D.forEach((d, i) => { const l = hyp(d[1] - q.x * s, d[2] - q.z); if (l < bd) { bd = l; b = i; } }); c[b][0] += q.x * s * a; c[b][1] += q.z * a; c[b][2] += a; });
      R = D.map((d, i) => { const q = c[i]; if (!q[2]) return d; const u = Math.min(1, q[2] / 2) * w; return [d[0], d[1] + clamp(q[0] / q[2] - d[1], -1.8, 1.8) * u, clamp(d[2] + clamp(q[1] / q[2] - d[2], -1.8, 1.8) * u, 1.6, 8.4)]; });
    } if (wary > .15) R = R.map((d, i) => i ? d : [d[0], d[1] * (1 - .55 * wary), Math.min(d[2], 3.4 - 1.0 * wary)]); return R;
  }

  // ---- deciding ----
  // whom to set: whoever has the shortest or the latest hands in front of her, more often the one who is scoring, hardly ever the same one three times running
  setTo(pl) {
    const m = this.m, f = m.func(1 - this.i), q = this.smart, w = {}, late = Math.max(...m.score) >= m.opt.target - 3, F = [f.LF, f.MF, f.RF].filter(p => p && !p.air);
    for (const k of OPT) {
      const o = pl.opt[k]; if (!o || !o.ok) continue; let v = this.ai.w[k] * (.4 + .84 * o.p.d.pow); const N = F.map(p => ({ h: p.reach + p.blkH, d: Math.abs(p.x - o.pc.x) })).sort((a, b) => a.d - b.d), run = o.T * 4.6; // how far a blocker gets while the ball is on its way
      // Favour a club's system only when the pass can support it. The
      // normal eligibility checks above still rule out a late attacker.
      const id=m.teams[this.i].id;
      if (id==='iron') v*=k==='L'||k==='R' ? 1.34 : .79;
      if (id==='bolt' && pl.q>=.68) v*=k==='Q'||pl.combo==='back'&&k==='R'||pl.combo==='in'&&k==='L' ? 1.65 : .86;
      // Pick an available runner. A libero or a setter who made the dig
      // cannot make an unavailable attack legal.
      if (id==='tide' && k==='P') {
        v*=pl.passer===o.p || o.lane?.rush ? .58 : pl.q>=.68 ? 1.94 : 1.26;
      }
      if (id==='beat' && pl.q>=.55) {
        const quick=k==='Q' || k==='R' && pl.combo==='back';
        v*=quick!==this.lastQuick ? 1.59 : .78;
      }
      if (id==='pine' && k==='R') {
        const line=N.length>1 && N[1].d<1.45 && N[0].d<.68;
        v*=line ? .54 : o.p.d.lefty ? 1.88 : 1.16;
      }
      if (id==='flare' && k!=='Q' && !o.lane?.rush && N[0]?.d>1.35) v*=1.46;
      if (id==='crown') {
        if (late && o.p.key==='c_queen') v*=1.42;
        else if (N[1]?.d>2.4 && k!==this.row[0]) v*=1.32;
      }
      if (id==='gale' && pl.q>=.68) v*=k==='Q'||k==='P'?1.24:1;
      if (N[0]) v *= 1 + q * clamp((2.92 - N[0].h) * 1.5, -.35, .50); v *= 1 + q * clamp(((N[1]?.d ?? 3) - run * .62) * .34, -.30, .55); // short hands; a second pair that cannot be there in time
      v *= clamp(1 + this.adapt * ((this.won[k] || 0) * .24 - (this.lost[k] || 0) * .20), .45, 2.2); if (k === this.row[0]) v *= this.row[1] >= 2 ? .30 : .74; if (late && o.p.d.star) v *= 1 + .5 * q; w[k] = Math.max(.04, v);
    }
    let k=m.rng.weighted(w);
    if (m.beatDump(pl)) {
      const gap=f.MF && Math.abs(f.MF.x-pl.tgt.x)>1.3;
      const dump=pl.S.key==='r_tempo' ? (this.lastDump ? .025 : gap ? .47 : .18)
        : (pl.S.key==='c_shadow' ? .07 : .015)+.05*q*(gap ? 1.5 : .6);
      if (m.rng.chance(dump)) k='D';
    }
    this.lastDump=k==='D';
    this.lastQuick=k==='Q'||k==='R'&&pl.combo==='back'||this.lastDump;
    if (!this.lastDump) this.row=k===this.row[0] ? [k,this.row[1]+1] : [k,1];
    return k;
  }
  // a run with a name: the right side hitter comes round behind the setter, or the left one cuts in behind the middle
  combo(q) { const c = this.ai.combo || 0; if (q < .68 || !this.m.rng.chance(c)) return ''; return this.m.rng.chance(.5) ? 'back' : 'in'; }
  // how often a hard swing turns out to be a feather: more against people who fall for it, or who are bad at throwing themselves down
  feint(k) { const q = this.smart, b = this.good('near') - this.good('far'), f = this.fell / this.met; return clamp(this.ai.tip * (k === 'Q' ? .6 : 1.25) + q * (.32 * Math.max(0, b - .1) + .20 * (f - .35)), .03, .34); }
  // Where to put a ball so that they have the most trouble with it. o: h the hit, spd, serve, short (a feather), again (on her way down already), pre (the lane she had in mind)
  lane(x,z) {
    // Go back to a loose pass. If the cover has shifted and the same
    // lane is dug cleanly, try the opposite depth or split the pair.
    let score=0, age=1;
    for(let i=this.reads.length-1;i>=0;i--,age*=.60){
      const r=this.reads[i], dx=Math.abs(r.x-x), dz=Math.abs(r.z-z);
      const reach=Math.max(0,1-hyp(dx,dz)/3.1);
      score+=age*((.70-r.quality)*reach*2.5+
        Math.max(0,r.quality-.75)*Math.min(1,dz/3.4)*Math.max(0,1-dx/2.8));
    }
    return clamp(score,-.9,1.1);
  }
  aim(pc, o = {}) {
    const m = this.m, def = 1 - this.i, s = m.teams[def].s, q = this.smart, L = m.court(def).filter(p => !(p.act.k === 'blk' && !o.serve) && !p.air), spd = o.spd || 22, G = k => this.good(k), sl = G('right') - G('left'), sd = G('deep') - G('short'), A = this.ai.aim ?? .55; let best = null, bv = -1e9;
    // Decide from the last completed plays. Do not react to steering,
    // held buttons or a future animation. A timeout clears this read.
    const adapt=this.adapt*(m.streak?.[def]>=2 ? 1.21 : .84);
    const Z = o.short ? [1.5, 2.0, 2.6, 3.3] : o.serve ? [3.6, 5, 6.2, 7.2, 8.1] : [3.2, 4.4, 5.6, 6.8, 7.7, 8.4]; for (let x = -4; x <= 4.01; x += .8) for (const d of Z) {
      const w = { x, z: s * d }, T = hyp(x - pc.x, w.z - pc.z) / spd + (o.short ? .45 : 0); let near = 9, two = 9, who = null; for (const p of L) { const g = o.again || o.serve ? p : p.goal, l = hyp(g.x - x, g.z - w.z) - Math.max(0, T - .16) * p.spd * .5 - .62 - p.d.rec * .22; if (l < near) { two = near; near = l; who = p; } else if (l < two) two = l; }
      let v = (clamp(near, -1.4, 1.3) * 1.15 + clamp(.8 - (two - near), 0, .8) * .45) * A; // away from everybody, or right between two of them
      if(this.reads.length)v+=adapt*this.lane(x,w.z);
      if (o.serve && m.teams[this.i].id==='flare') {
        // Change the receiver's depth before challenging the seam again.
        const seam=clamp(1-Math.abs(two-near)*1.3,0,1);
        const last=this.lastServeDepth;
        const change=last==null ? .21*(d-5) : last>5.5 ? (6-d)*.28 : (d-5)*.60;
        v+=.84*seam+change;
      }
      if (!o.serve && !o.short) {
        const id=m.teams[this.i].id;
        if(id==='iron') v+=.16*(d-6); // drive through to the end line
        if(id==='bolt') v+=.105*(Math.abs(x-pc.x)-Math.abs(d-4.8)); // quick cut
        if(id==='crown') v+=.38*clamp(.94-(two-near),0,.94); // split two defenders
        if(id==='gale') v+=.19*Math.abs(x)/4;
        if(id==='tide') v+=.13*(d-5)+.12*Math.abs(x-pc.x);
        if(id==='beat') v+=.31*clamp(1.2-Math.abs(d-4.4),0,1.2);
        if(id==='pine' && Math.abs(pc.x)>1.75) v+=.98*clamp(1-Math.abs(x-pc.x)*.38,0,1)+.09*(d-5);
        if(id==='flare') v+=.53*clamp(1.05-(two-near),0,1.05);
      }
      const lat = x * (def ? -1 : 1); v += q * ((lat < 0 ? sl : -sl) * Math.min(1, Math.abs(x) / 2) * 1.0 + (d < 4.6 ? sd : -sd) * .8); if (who) { const h = this.who[who.key]; v += q * ((.72 - who.d.rec) * .7 + (h ? (.78 - h[1] / h[0]) * .9 : 0) + (who.role === 'S' ? .28 : 0)); } // the weaker pair of hands; or the setter, who cannot set the ball she has just dug
      if (!o.serve && !o.short) { const b = m.blockedAt(def, o.h, w); v -= b * (o.again ? 1.1 + 1.3 * q : .30 + .55 * q); if (o.from) v -= Math.max(0, hyp(o.from.x - x, o.from.z - w.z) - 2.2) * .5; if (b > 0 && b < 1 && Math.abs(x) > 3 && x * pc.x > 0 && Math.abs(pc.x) > 2.4) v += 1.3 * q; if (d < 4.8 && Math.abs(x - pc.x) < 1.6) v -= .9; } // or off the outside hand and out
      v -= Math.max(0, Math.abs(x) - 3.4) * (o.serve ? 1.1 : .55) + Math.max(0, d - 7.6) * (o.serve ? 1.1 : .6); for (const z of this.mine) { const l = hyp(z.x - x, z.z - w.z); if (l < 1.8) v -= (1.8 - l) * .25 * q; } if (o.pre) v += Math.max(0, 1.5 - Math.abs(x - o.pre.x) * .7 - Math.abs(w.z - o.pre.z) * .18) * .7; v += m.rng.gauss() * (.95 - .75 * A); if (v > bv) { bv = v; best = w; }
    }
    if (o.serve && best) this.lastServeDepth=Math.abs(best.z);
    return best;
  }
  went(w) { this.mine.push(w); if (this.mine.length > 3) this.mine.shift(); } // she does not hit the same corner three times
  // hard when there is something to win or little to lose, safe when it matters, and change up if they read two of the same serve
  serveStyle(p) {
    const m=this.m, me=m.score[this.i], you=m.score[1-this.i];
    let jump=this.ai.srv*p.d.srv+.12+(you-me>2?.15:0)-(you>=m.opt.target-1?.2:0);
    if (m.teams[this.i].id==='flare') jump=p.key==='f_glint' ? .72 : p.key==='f_dawn' ? .1 : .19;
    const last=this.srv.at(-1);
    if(last){
      const pair=this.srv.slice(-2);
      const read=pair.length===2 && pair.every(s=>s.st===last.st && s.v>.77);
      const follow=read ? -.59 : last.v<.48 ? .31 : 0;
      jump+=(last.st==='jump'?1:-1)*this.adapt*follow;
    }
    return m.rng.chance(clamp(jump,.05,.95)) ? 'jump' : 'float';
  }

  // ---- telling each other ----
  // What their captain calls out before the next serve once something has become a habit over there. Whoever listens knows what they are waiting for.
  talk() {
    const m = this.m, r = m.rally; if (this.focus > 0) this.focus--; if (m.score[1 - this.i] - m.score[this.i] >= 3 && m.streak[1 - this.i] === 3) this.focus = 3; if (r < this.quiet || !m.rng.chance(.25 + this.adapt * .6)) return null;
    const you = m.teams[1 - this.i], P = this.expect(1, 0), N = { L: '左翼', R: '右翼', P: '後排' }, say = (k, v, t, d = '') => { if (this.said[k] !== undefined && r - this.said[k] < 9) return null; this.said[k] = r; this.quiet = r + 2 + (m.rng.next() * 2 | 0); return { k, v, t, d }; }; let o = null; // v: the recorded line (cap + v), t: the same words for the balloon, d: a detail in small letters
    if (this.n >= 4) { const k = OPT.reduce((a, b) => P[b] > P[a] ? b : a); if (P[k] > .46) { const p = you.rot.find(q => q.front && q.role === (k === 'Q' ? 'MB' : k === 'R' ? 'OPP' : 'OH')); o = say('set' + k, k, { Q: '又是快攻！看緊中間！', L: '又往左邊！靠過去！', R: '又往右邊！靠過去！', P: '小心後排！' }[k], k === 'Q' ? p ? `注意 ${p.d.no} 號` : '' : `她們一直托${N[k]}`); if (o) return o; } }
    if (this.wary() > .3) { o = say('tip', 'tip', '小心吊球！', '前面留一個人'); if (o) return o; } const S = this.spots.filter(q => !q.tip).slice(-6); if (S.length >= 5) { const e = S.reduce((a, q) => a + (Math.abs(q.x) > 1.2 ? Math.sign(q.x) : 0), 0); if (Math.abs(e) >= 4) { o = say('side', 'side', '她們老打同一邊！', '後排靠過去'); if (o) return o; } if (S.filter(q => q.z > 6.3).length >= S.length - 1) { o = say('deep', 'deep', '後排退一步！', '她們的球都很深'); if (o) return o; } }
    if (this.good('far') < .42 && this.touch.far[0] > 4) { o = say('far', 'far', '多吊幾球！', '她們撲救不穩'); if (o) return o; } const d = this.good('left') - this.good('right'); if (Math.abs(d) > .24 && Math.min(this.touch.left[0], this.touch.right[0]) > 3) { o = say('weak', 'weak', '打她們弱的那邊！', `${d < 0 ? '左' : '右'}邊接不好`); if (o) return o; }
    const bad = Object.entries(this.who).filter(([, w]) => w[0] > 4 && w[1] / w[0] < .52).sort((a, b) => a[1][1] / a[1][0] - b[1][1] / b[1][0])[0], p = bad && you.all.find(q => q.key === bad[0]); if (p) { o = say('who' + p.key, 'who', '發球找她！', `${p.d.no} 號 ${p.d.name}`); if (o) return o; } return null;
  }
}
