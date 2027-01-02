// One finger. Short actions are timed on contact with the screen.
// A longer press builds power during the approach and is timed on release.
// A serve can start with a separate toss or one continuous hold.
import { COMMAND, PARTNER, HELPS, duoOf } from './growth.js';
import { G, NET, BALL_R } from './config.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, hyp = Math.hypot, ss = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };

export const PULL = .38; // how far a direction has to lean before it counts
export const WAYS = { l: [-1, 0], r: [1, 0], u: [0, 1], d: [0, -1], x: [0, 0, { cmd: 1 }], y: [0, 0, { cmd: 2 }], z: [0, 0, { duo: 1 }] }; // x, y: a command somebody has learned; z: a play for two

// Time runs as in a real match. Two moments are stretched: our spiker in the air, and the ball on its way to our digger. (read: their spiker in the air, set: the ball falling into the setter's hands)
export const PACE = {
  easy: { air: .25, save: .32, read: .42, set: .62 },
  normal: { air: .31, save: .40, read: .52, set: .80 },
  hard: { air: .40, save: .54, read: .66, set: 1 },
};
const TAP_TIME=.095;
function direction(way) {
  if(way?.pt) return {x:clamp(way.pt.x/4.7,-1,1),y:clamp((Math.abs(way.pt.z)-6)/3,-1,1),pt:way.pt};
  const [x,y,command]=WAYS[way]||[0,0];
  return {x,y,cmd:command?.cmd,duo:command?.duo,pt:undefined};
}
const LATE = { easy: .42, normal: .25, hard: .13 };  // a pass or a set: so long the ball rests on her arms for a thumb that is late. (A spike has no such grace: see deadline.)

export const hand = {
  // One pointer owns a single contact. A jump and its hit share the
  // same object, while a dig can never carry over to the following set.
  down(sub = 0, way = null) {
    if (this.press) return;
    this.stats.press++;
    if (this.over || this.state === 'point') {
      if (this.over || this.rt - this.stR > .9) { this.skip = true; this.hurry = this.rt; }
      return;
    }
    this.stats.livePress=(this.stats.livePress||0)+1;
    if (this.state === 'preServe' && this.serviceBeat) this.serviceBeat.skip = true;
    if (this.state === 'serveWait' && this.t - this.stT > .3 && this.srvStyle) {
      this.cancel('srv'); const s = this.srvStyle; this.srvStyle = null; this.toss(s);
    }
    let toss = false;
    if (this.state === 'serveWait' && this.isHuman(this.serving)) {
      if (this.rt - (this.hurry ?? -9) < .35 || this.t - this.stT < .12) return;
      this.pull = this.sel = null;
      const sink = way === 'x' && this.command(this.server, 'serve');
      this.toss(way === 'd' || sink ? 'float' : 'jump');
      if (sink && this.hit) {
        this.hit.sink = true; this.hit.fine = !!this.server.n.cmd2;
        this.emit('command', { p: this.server, n: sink.n });
      }
      way = null;
      toss = true;
    }
    const bt = this.beat;
    // Calling a side before the block cue only repositions the defence.
    if (!bt && this.cv && (way==='l'||way==='r')) {
      this.coverSide(way==='l'?-1:1);
      return;
    }
    if (!bt || bt.done || bt.whiff || (bt.rel && !bt.rel.tap)) return;
    const attack = bt.kind === 'jump' || bt.kind === 'hit';
    const h = attack ? this.hit : null;
    if (attack && (!h || h.swung || h.whiff || !this.isHuman(h.p.team))) return;
    if (!attack && !['set','recv','block'].includes(bt.kind)) return;
    if(h?.aimLocked)way=h.lockWay;
    const d = direction(way);
    const P = this.press = { bt, h, toss, rt:this.rt+sub, way, d,
      ready:!toss && this.inRing(bt,sub), e:this.inputError(bt,sub) };
    if (bt.kind === 'block') {
      if (d.x) this.coverSide(d.x);
      else if (d.cmd) bt.lid = this.lidBy();
      return;
    }
    if (way) this.direct(P,bt);
    if (!toss && P.ready) this.commitPress(P,bt,P.e,0);
  },
  inputError(bt,sub=0) {
    if (bt.kind === 'block') return this.t - bt.aim + sub;
    if (this.lesson?.first && bt.at === undefined) {
      const left=bt.ideal-this.t;
      return left<.21 ? this.cal : -left+sub;
    }
    return -this.realLeft(bt)+sub;
  },
  ringLead(bt) {
    const feel=bt.who?.n?.feel ? 1.3 : 1;
    return Math.max(.09,this.win.g * feel * (1-(bt.flutter||0)));
  },
  inRing(bt,sub=0) {
    return !!bt && !bt.done && !bt.whiff && bt.kind!=='jump' &&
      this.inputError(bt,sub)>=-this.ringLead(bt)-1e-6;
  },
  ownsBeat(P,bt) {
    return !!(P && bt && !bt.done && !bt.whiff &&
      (P.h ? P.h===this.hit && !P.h.swung && !P.h.whiff &&
        (bt.kind==='hit'||bt.kind==='jump') : P.bt===bt));
  },
  coverSide(x) {
    this.half=this.half===x ? 0 : x;
    if (this.cv) this.cv.side=this.half;
    this.emit('ready',{beat:'cover',who:null});
  },
  direct(P,bt) {
    bt.way=P.d;
    bt.wayT ??= this.realLeft(bt);
    if (P.h) this.sel={h:P.h,rt:this.rt,...P.d};
    if (P.rel && bt.rel===P.rel) Object.assign(bt.rel,P.d);
  },
  slide(way,sub=0) {
    const bt=this.beat, P=this.press;
    if (!this.ownsBeat(P,bt) || !WAYS[way] || way===P.way || P.way?.pt) return;
    this.updateLoad(bt,sub);
    if (P.h?.aimLocked) return;
    P.way=way; P.d=direction(way);
    if (bt.kind==='block') { if(P.d.x)this.coverSide(P.d.x); return; }
    this.direct(P,bt);
  },
  updateLoad(bt,sub=0) {
    const P=this.press;
    if (!this.ownsBeat(P,bt) || P.rel || bt.kind==='block'||bt.kind==='set') return 0;
    const attack=!!P.h, h=P.h;
    const age=this.rt+sub-P.rt;
    if(age<=TAP_TIME) return 0;
    const value=clamp((age-TAP_TIME)/(attack ? .34 : .17),0,1);
    bt.held=age;
    if (!attack) {
      if (!bt.out && bt.hard) bt.bracing=value;
      return bt.bracing||0;
    }
    const lane=this.shot(h,P.d).k;
    const soft=h.opt!=='SV' && (lane==='tip'||lane==='fake'||lane==='tool');
    const charge=soft ? 0 : value;
    bt.load=charge;
    if(bt.kind==='jump')h.gather=charge;
    if (charge===1 && !h.aimLocked) {
      // Snapshot the actual world point, even at neutral. Previews must
      // never consume the simulation RNG or follow a later moving block.
      const w=h.opt==='SV' ? P.d.pt || (hyp(P.d.x,P.d.y)<.25 ?
        this.neutralAim(h) : this.aimTarget(h.p.team,h,P.d)) :
        this.shotAt(h,P.d)||this.neutralAim(h);
      h.aimLocked=true;
      h.lockWay=P.way;
      h.target={x:w.x,z:w.z};
      this.emit('lockAim',{p:h.p});
    }
    return charge;
  },
  up(sub=0) {
    const bt=this.beat, P=this.press;
    if (!this.ownsBeat(P,bt)) { this.press=null; return; }
    const charge=this.updateLoad(bt,sub);
    this.press=null;
    if (P.rel) {
      if (bt.at!==undefined) this.settle(bt);
      return;
    }
    const held=this.rt+sub-P.rt;
    // The first tap only tosses. Allow for a slow lift-off on phones.
    if(P.toss && held<.20) {
      bt.held=bt.load=0;
      if(P.h)P.h.gather=0;
      return;
    }
    if (bt.kind==='block' && P.d.x) return;
    if ((!P.ready && held<=TAP_TIME) || !this.inRing(bt,sub)) return this.whiff(bt);
    if (bt.kind==='block') return this.goUp(bt,null,P.ready?P.e:this.inputError(bt,sub));
    this.commitPress(P,bt,this.inputError(bt,sub),charge);
  },
  cancelPress() {
    const P=this.press, bt=this.beat;
    this.press=null;
    if (!this.ownsBeat(P,bt) || P.rel) return;
    bt.load=bt.bracing=bt.held=0;
    bt.way=bt.wayT=bt.lid=undefined;
    if (P.h) {
      P.h.gather=0;
      // Losing capture must not unlock an already committed aim.
      if(!P.h.aimLocked)this.sel=null;
    }
  },
  whiff(bt) {
    const attack=bt.kind==='jump'||bt.kind==='hit';
    bt.whiff=true; bt.rel=null; bt.load=bt.bracing=0;
    if(attack && this.hit) {
      this.hit.whiff=true;
      this.hit.gather=0;
    }
    const a=bt.who?.act;
    if(a){
      a.whiff=true;
      if(attack && bt.kind==='hit'){
        a.tc=Math.min(bt.ideal-.045,this.t+.095);
        a.swing=a.tc-.075;
      }
    }
    this.emit('early',{beat:attack?'hit':bt.kind,who:bt.who,whiff:true,takeoff:bt.kind==='jump'});
  },
  commitPress(P,bt,e,charge,auto=false) {
    const g=auto ? 'g' : this.judge(e-this.cal,bt.who);
    const amount=charge*(g==='p'?1:g==='g'?.82:.46);
    bt.rel=P.rel={...P.d,e,g,rt:this.rt,late:e>.05?1:0,charge:amount,auto};
    if(bt.kind==='recv' && this.dig) this.dig.brace=amount;
    if(!auto && Math.abs(e)<.24 && !this.lesson?.first)
      this.cal=clamp(this.cal+(e-this.cal)*.10,-.02,.10);
    this.emit('letgo',{beat:bt.kind,who:bt.who,e,charge:amount});
    if(bt.at!==undefined) this.settle(bt);
  },
  get holding() { return !!this.press; },
  theirs() { return !!this.cv || !!this.setPlan && !this.isHuman(this.setPlan.i) && (this.state === 'pass' || this.state === 'set') && this.human !== null; },
  // the word that counts right now
  aimNow() { const bt = this.beat, live = bt && !bt.done, S = this.sel?.h === this.hit && this.sel; return this.fix || live && (bt.rel || bt.way) || S || (this.half && this.theirs() ? { x: this.half, y: 0 } : null) || { x: 0, y: 0 }; },
  judge(e, who) { const a = Math.abs(e), w = this.win, f = who?.n?.feel ? 1 : 0; return a <= w.p * (1 + f * .35) ? 'p' : a <= w.g * (1 + f * .30) ? 'g' : 'o'; },
  // Ball and hand are together. True: it is decided, the world goes on; false: the ball stays where it is for a blink, the thumb may still be on its way.
  settle(bt) {
    if (bt.whiff) {
      bt.done=true; this.beat=null; bt.miss?.(); return true;
    }
    const r = bt.rel, lv = this.opt.level;
    if (!r && !bt.out && this.rt - bt.at < (this.lesson?.first ? 9 : bt.kind === 'hit' ? 0 : (LATE[lv] ?? .20) * (1 + 2.6 * (bt.who?.u?.spd || 0)) + this.cal)) return false;
    if (r && !r.x && !r.y && this.press && !this.press.way && this.press.rt >= r.rt - .02 && this.rt - r.rt < .07) return false; // the thumb is still on the glass and may slide
    bt.done = true; this.beat = null;
    if (!r) { this.emit('late', { beat: bt.kind, who: bt.who, out: bt.out, cover: bt.cover }); bt.miss?.(); return true; }
    const g = r.g, gold = bt.kind === 'hit' && this.hit?.opt !== 'SV' && this.ready() && (g === 'p' || g === 'g') && !['tip', 'tool'].includes(this.shot(this.hit, r).k);
    if(bt.kind==='hit' && this.hit) this.hit.inputCharge=r.charge||0;
    bt.grade = g; bt.err = r.e; this.relE = bt.kind === 'set' ? -(bt.wayT ?? 0) : r.e; this.emit('judge', { beat: bt.kind, grade: g, err: r.e, who: bt.who, off: false, col: gold || bt.col === 'y' ? 'y' : 'r', tap: r.tap, late: r.late });
    if (g === 'p') this.stats.perfect++; this.feed((g === 'p' ? .062 : g === 'g' ? .034 : .008) * (bt.who?.n?.gas ? 1.4 : 1));
    if (r.pt && this.hit?.opt === 'SV') this.hit.target = { ...r.pt }; if (r.cmd && bt.kind === 'recv' && this.dig && this.command(this.dig.b?.p, 'recv')) { this.dig.fly = 1; this.emit('command', { p: this.dig.b.p, n: COMMAND[this.dig.b.p.key].n }); }
    this.fix = { x: r.x, y: r.y, cmd: r.cmd, duo: r.duo }; this.stick.cmd = this.stick.duo = 0; Object.assign(this.stick, this.fix); bt.fn(g, 'hit'); this.fix = null; this.stick.cmd = this.stick.duo = 0; return true;
  },
  leapNow(bt) { // she takes off by herself; a set that came at the right moment lifts her higher
    const g = this.hit?.opt === 'SV' || this.soul[1] === 2 ? 'p' : 'g'; bt.done = true; this.beat = null; bt.grade = g; this.emit('judge', { beat: 'jump', grade: g, err: 0, who: bt.who, off: false, col: 'r', quiet: 1 }); bt.fn(g); return true;
  },

  // ---------- time ----------
  rate(bt, L) { // how fast time runs with L seconds of play left before the touch
    const Z = this.lesson; if (Z && !bt.whiff && bt.kind !== 'block') { if (Z.first && !bt.rel && bt.kind !== 'jump' && L < (bt.kind === 'recv' ? .20 : .16)) return .008; /* the very first time the world waits for the tap */ return this.rate_(bt, L) * (Z.n < 2 ? .70 : .85); }
    return this.rate_(bt, L);
  },
  rate_(bt, L) {
    const v = PACE[this.opt.level] || PACE.normal, D = this.dig, h = this.hit;
    if (bt.kind === 'hit') { if (h?.opt === 'SV') return h.float ? 1 : lerp(.55, 1, ss(.05, .26, L)); return lerp(v.air * (this.ready() ? .86 : 1), .85, ss(.27, .42, L)); }
    if (bt.kind === 'recv') { if (bt.cover) return .36; const I = D?.info; if (!I || I.serve) return lerp(.80, 1, ss(.04, .24, L)); if (D.touched) return D.spd < 9 ? .85 : .55; return D.spd < 12 ? .9 : v.save * (D.special ? .85 : 1); }
    if (bt.kind === 'set') return lerp(v.set, 1, ss(.25, .50, L));
    return 1;
  },
  natural(bt) { const L = bt.ideal - this.t, n = 14, d = L / n; if (L <= 0) return 0; if ((bt.kind === 'jump' || bt.kind === 'block') && !this.lesson) return L; let s = 0; for (let i = 0; i < n; i++) s += d / this.rate(bt, (i + .5) * d); return s; },
  realLeft(bt = this.beat) { return !bt ? 9 : bt.at !== undefined ? bt.at - this.rt : this.natural(bt) + Math.max(0, this.freeze); },
  due(bt) { return this.rt + this.realLeft(bt); },
  film(v, sec) { this.fv = v; this.fl = sec; }, // the director may slow a moment nobody has to steer
  colour(bt) { return !bt ? 'r' : bt.kind === 'hit' && this.hit?.opt !== 'SV' && this.ready() ? 'y' : bt.col || 'r'; },
  scaleWanted() {
    if (this.state === 'point') return this.tsWant; if (this.human === null) return 1;
    const bt = this.beat, live = bt && !bt.done && bt.kind !== 'block' && (bt.kind !== 'jump' || this.lesson); if (live) return this.rate(bt, Math.max(0, bt.ideal - this.t)); if (this.fl > 0) return this.fv;
    const h = this.hit, v = PACE[this.opt.level] || PACE.normal; if (h && !h.swung && h.p.air && h.opt !== 'SV' && !this.isHuman(h.p.team)) return v.read;
    const D = this.dig; if (D && this.isHuman(D.def) && !D.info.serve && !D.touched && D.spd > 12) return v.save;
    return 1;
  },
  update(realDt) { // called once per frame with real seconds
    this.rt += realDt;
    const press=this.press;
    if(press && !this.ownsBeat(press,this.beat)) this.press=null;
    if (this.human !== null) { const A = this.aimNow(); this.stick.x = A.x; this.stick.y = A.y; this.stick.cmd = A.cmd || 0; this.stick.duo = A.duo || 0; } if (this.fl > 0) this.fl -= realDt; if (this.freeze > 0) { this.freeze -= realDt; return; }
    if (this.waits()) return;
    const want = Math.min(1, this.scaleWanted()), ease = 1 - Math.exp(-realDt * (want < this.ts ? 30 : 13)); this.ts += clamp((want - this.ts) * ease, -11 * realDt, 3.4 * realDt);
    let dt = realDt * this.ts;
    while (dt > 1e-6) { let s = Math.min(dt, 1 / 120); const b = this.beat, stop = b && !b.done && b.kind !== 'block' && b.kind !== 'jump' && !(b.kind === 'hit' && !b.rel && !this.lesson?.first); /* a spike is never held up: the ball comes down, she comes down, and that is how long she has */ if (stop && this.t + s > b.ideal) { s = b.ideal - this.t; if (s > 1e-6) this.step(s); dt -= Math.max(s, 1e-5); if (this.beat === b && this.waits()) break; continue; } this.step(s); dt -= s; this.waits(); if (this.freeze > 0) break; }
    const b = this.beat; if (b && !b.done) b.T1 = this.due(b);
  },
  waits() { // is the world waiting for the finger?
    const bt=this.beat, P=this.press;
    if(!bt||bt.done) return false;
    if(bt.kind==='block' && !P?.d.x && this.ownsBeat(P,bt) && this.t>=bt.aim) {
      // A quick tap keeps its down-time grade even if the finger is
      // still on the screen at take-off. Only an early hold is assisted.
      if(!P.ready && this.rt-P.rt<=TAP_TIME)return false;
      this.press=null; this.goUp(bt,P.ready?null:'g',P.e); return false;
    }
    const guiding=this.lesson?.first && bt.kind!=='jump' && bt.kind!=='block';
    if(guiding && this.ownsBeat(P,bt) && !P.rel && this.inRing(bt)){
      P.prompt ??= this.rt;
      if(this.rt-P.prompt>.32 && this.rt-P.rt>.45){
        const charge=this.updateLoad(bt);
        this.press=null;
        this.commitPress(P,bt,0,charge,true);
      }
    }
    if (this.t < bt.ideal-1e-4) return false;
    if (bt.kind === 'jump') { if (!this.leapNow(bt) && this.t >= (bt.last ?? bt.ideal)) { bt.done = true; this.beat = null; bt.miss?.(); } return false; }
    if (bt.kind === 'block') { bt.done = true; this.beat = null; bt.miss?.(); return false; }
    if (bt.whiff) return !this.settle(bt);
    // Holding through contact is safe but cannot earn Perfect. Only
    // commit a real hold here, never a short tap before the ring opened.
    if (this.ownsBeat(P,bt) && !P.rel && this.rt-P.rt>TAP_TIME) {
      const charge=this.updateLoad(bt);
      this.press=null;
      this.commitPress(P,bt,0,charge,true);
    }
    bt.at ??= this.rt; if (bt.kind === 'hit' && !bt.rel && !this.lesson?.first && this.t < (bt.dead ??= this.deadline(bt))) return false; return !this.settle(bt);
  },

  // How long can she still reach it? The ball falls, and so does she. When it has come down to her forehead, or her feet are nearly on the floor, the chance is gone.
  deadline(bt) {
    const h = this.hit, q = this.ball.path, p = h?.p; if (!h || !q) return bt.ideal; const end = p.air ? p.air.t0 + 2 * p.air.v / G - .05 : bt.ideal + .5; let t = bt.ideal;
    for (; t < end; t += .008) { const P = q.at(t), y = p.heightAt(t), dx = P.x - p.x - p.vx * (t - this.t), dz = P.z - p.z - p.vz * (t - this.t); if (P.y < y + p.d.h * .97 || dx * dx + dz * dz > .81) break; } return Math.max(bt.ideal + .02, t);
  },

  // ---------- what a held finger does to her, step by step ----------
  guard() {
    const bt = this.beat, live = bt && !bt.done, h0 = this.hit;
    if(live && !bt.whiff) {
      this.updateLoad(bt);
      if(bt.kind==='hit' && !bt.rel && h0) h0.p.act.swing=Math.max(bt.ideal-.073,this.t+.02);
    }
    { // they watch her arm: a direction given away early is a direction shut; the best of them change over by themselves
      const h = this.hit; if (h && !h.swung && h.p.air && h.opt !== 'SV' && this.isHuman(h.p.team) && !h.slid) { const lv = this.opt.level, q = this.teams[1 - h.p.team].ai.smart, r = this.sel?.h === h && this.sel.rt < this.rt - .25 && (this.sel.x || this.sel.y) ? this.sel : this.beat?.kind === 'hit' && this.beat.wayT > .5 ? this.beat.way : null; if (r && !h.peek) { h.peek = true; const k = this.shot(h, r).k; if ((k === 'line' || k === 'cross') && this.rng.chance(({ easy: 0, hard: 1.15 }[lv] ?? .6) * q)) this.slideBlock(h, k); }
        if (!h.trick && this.t > h.th - (lv === 'hard' ? .17 : .21)) { h.trick = true; if (this.rng.chance(({ easy: 0, hard: .62 }[lv] ?? .20) * q)) this.slideBlock(h); } } }
    const cv = this.cv; if (!cv || this.hit !== cv.hit) return; cv.side = this.half || 0; cv.on = !!cv.side;
    for (const [p, x] of cv.list) if (p.act.k !== 'recv' && !p.air && p.down < this.t) p.goal.x = clamp(x + cv.side * 1.25, -4.1, 4.1);
    for (const p of this.blk?.list || []) if (!p.air && p.act.k === 'blk' && !p.act.wait && p.act.tgt !== undefined) p.goal.x = p.act.x = clamp(p.act.tgt + cv.side * .34, -4.2, 4.2);
  },

  // ---------- defence ----------
  // They have set. A tap on the button sends the front row up; a word at the side sends everybody to that half.
  askBlock(pl, o, th, ai) {
    const k = pl.choice, main = this.blk.list[0], lead = p => Math.sqrt(2 * p.blkH / G) * .82, tip = k !== 'D' && !o.zero && this.rng.chance(ai.tip2 ?? this.brain[pl.i].feint(k)); if (this.hit) this.hit.plan = tip; if (!main) return;
    const aim = Math.max(this.t + .06, th - lead(main) + .02); for (const p of this.blk.list) if (Math.abs((p.act.x ?? p.x) - o.pc.x) < 1.75) { p.act.tj = aim; p.act.soft = 1; }
    const up = g => { const L = this.blk.list.filter(p => !p.air).sort((a, b) => Math.abs(a.x - o.pc.x) - Math.abs(b.x - o.pc.x)), U = L.filter((p, i) => !i || Math.abs(p.x - o.pc.x) < 1.75), B = this.blk.big = this.beatBig(o, g), sd = this.cv?.side || 0; if (B && !U.includes(B)) U.push(B); for (const p of U) { p.act.x = p.x; const d = o.pc.x + sd * .34 - p.x; this.leap(p, p === B ? 'p' : g); if (Math.abs(d) > .12) p.vx = clamp(d / .34, -3.4, 3.4); } this.sealLane(U, o, B); };
    this.setBeat('block', main, th - .02, .8, null, { aim, up, tip, brain: this.brain[pl.i], miss: () => { this.brain[pl.i].sawBlock(tip, true); } });
  },
  goUp(bt, soft, error) {
    const v = PACE[this.opt.level] || PACE.normal, d = error ?? (this.t - bt.aim), e = d < 0 ? d / lerp(1, v.read, clamp(1 + d / .1, 0, 1)) : d / v.read, a = Math.abs(e - this.cal), w = this.win; let g = a <= w.p ? 'p' : a <= w.g ? 'g' : a <= .40 ? 'o' : 'b'; if (soft) g = soft; if (bt.lid && !bt.lid.air) { bt.lid.act.lid = bt.lid.n.cmd2 ? .55 : .36; if (g === 'g') g = 'p'; else if (g === 'o') g = 'g'; this.cv_lid = 1; this.emit('command', { p: bt.lid, n: COMMAND[bt.lid.key].n }); }
    bt.done = true; this.beat = null; bt.brain.sawBlock(bt.tip, false); this.emit('judge', { beat: 'block', grade: g, err: e, who: bt.who, off: false, col: this.ready() && g !== 'b' ? 'y' : 'r' }); if (g === 'p') this.stats.perfect++; this.feed(g === 'p' ? .05 : g === 'g' ? .03 : 0); bt.up(g);
  },
  // Their spiker turns her shoulders where she is going to hit. The clever ones lie with them now and then, and give themselves away only at the last moment.
  show_(h, again) {
    if (this.human === null || this.isHuman(h.p.team) || !h.target) return; const half = w => w.x > .9 ? 1 : w.x < -.9 ? -1 : 0, lie = !again && !h.tip && this.opt.level !== 'easy' && this.rng.chance(this.teams[h.p.team].ai.smart * (this.opt.level === 'hard' ? .46 : .16)), k = half(h.target) * (lie ? -1 : 1), wing = Math.abs(h.pc.x) > 1.5 && Math.sign(h.pc.x) === k;
    // A back-row player steps into an unguarded short seam as the arm
    // comes through. Follow only a readable wind-up, never the final
    // trajectory, a feint or a late change. The finger still steers her lane.
    if (!again && !lie && !h.tip && !h.sq && this.cv?.hit === h && Math.abs(h.target.z) < 5.25) {
      const dist=p=>hyp(p.x-h.target.x,p.z-h.target.z);
      const awake=this.cv.list.filter(([p])=>!p.air && p.down<this.t && p.act.k==='ready');
      const lane=awake.sort(([a],[b])=>dist(a)-dist(b))[0];
      if(lane && dist(lane[0])>2.12){
        const [p,x]=lane, r=Math.min(.65,1.6/dist(p));
        lane[1]=lerp(x,h.target.x,r);
        p.goal.z=lerp(p.goal.z,h.target.z,r);
      }
    }
    h.lie = lie; h.p.act.dirYaw = k * (wing ? .34 : .58) * (h.tip ? .6 : 1); // towards the half of the floor it is meant for, a little more than she would in life
  },
  side(path, i, serve) { // which side of our court is this one going to, and did we cover it?
    const cv = this.cv; if (serve || this.human !== 1 - i) return { guess: 0, half: 0 }; this.cv = null; const w = path.at(path.tDown(BALL_R)), half = w.x > .9 ? 1 : w.x < -.9 ? -1 : 0, c = cv?.side || 0; this.half = 0; return { half, guess: !c || !half ? 0 : c === half ? 1 : -1 };
  },
  // after a poor pass there is hardly a choice left, and the other side knows it too
  reachable(pl) { const O = pl.opt, q = pl.q; if (O.Q && q < .66) O.Q.ok = false; if (O.P && q < .54) O.P.ok = false; if (q < .44 && O.L?.ok && O.R?.ok) { const d = o => Math.abs(o.pc.x - pl.tgt.x); O[d(O.L) <= d(O.R) + 1.2 ? 'R' : 'L'].ok = false; } },

  // ---------- attack ----------
  // Four ways to finish: down the line, across the court, a feather over the hands, or off the hands and out. No pull: she looks for the safest ball herself.
  // ---------- what they have learned: a command of her own, and the plays for two (growth.js) ----------
  command(p, when) { const c = p && p.n?.cmd && COMMAND[p.key]; return c && c.when === when ? c : null; },
  lidBy() { return (this.blk?.list || []).filter(p => !p.air && this.command(p, 'block')).sort((a, b) => Math.abs(a.x - this.blk.o.pc.x) - Math.abs(b.x - this.blk.o.pc.x))[0] || null; },
  // may the setter play one of these? [the quick set nobody sees, the ball straight over the net, the play for two]
  offers(pl = this.setPlan) {
    if (!pl || pl.i !== this.human || pl.emergency) return {}; const O = {}, q = pl.opt.Q, c = q && this.command(q.p, 'set'), S = this.command(pl.S, 'set'); if (c && q.ok && pl.q > (q.p.n.cmd2 ? .40 : .60)) O.x = c; if (S && pl.S.front && pl.q > .30) O.y = S; const D = this.duo(pl); if (D) O.z = D; return O;
  },
  duo(pl) {
    for (const k in pl.opt) { const o = pl.opt[k], p = o.p, a = PARTNER[p.key]; if (!o.ok || !a || !p.n?.duo || HELPS.has(p.key)) continue; const q = this.court(this.human).find(b => b.key === a); if (!q || !q.n?.duo) continue; const c = p.n.duo2 || q.n.duo2 ? .25 : .5; if (this.heat < c - .001 || pl.q < .42) continue; return { ...duoOf(p.key), k, a: p, b: q, cost: c }; } return null;
  },
  play2(pl, st) {
    const O = st.cmd || st.duo ? this.offers(pl) : null; if (!O) return ''; if (st.duo && O.z) { const D = O.z; pl.duo = { n: D.n, c: D.c, a: D.a, b: D.b }; pl.mix = false; this.heat = Math.max(0, this.heat - D.cost); const o = pl.opt[D.k]; o.T = Math.min(o.T, D.k === 'Q' ? .34 : .80); this.emit('duo', { ...pl.duo, k: D.k }); return D.k; }
    if (st.cmd === 1 && O.x) { pl.flash = true; pl.mix = false; this.emit('command', { p: pl.opt.Q.p, n: O.x.n }); return 'Q'; } if (st.cmd === 2 && O.y) { pl.mix = false; this.emit('command', { p: pl.S, n: O.y.n }); return 'D'; } return '';
  },

  shot(h, st) {
    if (h && st?.cmd && h.opt !== 'SV') { const c = this.command(h.p, 'hit'); if (c) return { k: c.lane, d: -Math.sign(h.pc.x || 1) }; }
    if (!h || !st || hyp(st.x, st.y) < PULL) return { k: '' }; if (Math.abs(st.y) > Math.abs(st.x) * 1.1) return { k: st.y > 0 ? 'tool' : 'tip' };
    const d = Math.sign(st.x), x = h.pc.x; return { k: Math.abs(x) > 1.7 && d === Math.sign(x) ? 'line' : 'cross', d };
  },
  outer(h) { // the hand on the outside of their block, and which way is out
    const s = 1 - h.p.team, B = this.court(s).filter(b => b.act.k === 'blk' && Math.abs((b.act.x ?? b.x) - h.pc.x) < 1.35 && !b.act.bit), x = h.pc.x, d = Math.abs(x) > 1.2 ? Math.sign(x) : 0; if (!B.length) return null; let best = null; for (const b of B) for (const o of d ? [d] : [-1, 1]) { const X = (b.act.x ?? b.x) + o * .34, c = Math.abs(X - x) + (B.some(q => q !== b && Math.abs((q.act.x ?? q.x) - X) < .34) ? 3 : 0); if (!best || c < best.c) best = { c, X, o, b }; } return best;
  },
  shotAt(h, st = this.aimNow()) { // where it would come down, for the marker and her shoulders; null without a pull
    const S = this.shot(h, st), s = h.p.s, c = h.pc; if (!S.k) return null; if (S.k === 'tip') return { x: clamp(c.x * .92 + st.x * 1.4, -4, 4), z: -s * 2.1 };
    if (S.k === 'tool') { const o = this.outer(h), u = Math.abs(c.z) / (Math.abs(c.z) + 6.5); return o ? { x: clamp(c.x + (o.X - c.x) / u, -5.2, 5.2), z: -s * 6.5, X: o.X } : { x: Math.sign(c.x || 1) * 4.1, z: -s * 8.4 }; }
    const g = Math.sign(c.x || 1); if (S.k === 'blast') return { x: clamp(c.x * .55, -3.2, 3.2), z: -s * 6.4 }; if (S.k === 'sharp') return { x: -g * 4.0, z: -s * 2.95 }; if (S.k === 'bend') return { x: g * 3.9, z: -s * 7.2 }; if (S.k === 'fake') return { x: clamp(c.x * .25, -1.6, 1.6), z: -s * 4.3 };
    return this.lane(h, S, c, S.k === 'line' ? 7.4 : 5.6);
  },
  // A lane is where the ball crosses the net: straight in front of her, or an arm's length to the inside. Hands that stand there stop it.
  lane(h, S, c, z) { const s = h.p.s, wing = Math.abs(c.x) > 1.7, u = Math.abs(c.z) / (Math.abs(c.z) + z); return S.k === 'line' ? { x: S.d * 3.95, z: -s * z } : { x: clamp(c.x + S.d * (wing ? .66 : .56) / u, -3.7, 3.7), z: -s * z }; },
  laneTarget(i, h, pos) {
    const st = h.aim || { x: 0, y: 0 }, S = this.shot(h, st), w = this.shotAt(h, st), s = i ? -1 : 1; if (!w) return this.openSpot(i, false, h);
    if (S.k === 'tool') { if (w.X === undefined) return w; const D_ = Math.sign(w.X - h.pc.x) || 1, A = this.teams[1 - i].ai, X = w.X + this.rng.gauss() * { p: .02, g: .06, o: .12 }[h.hg] + (this.rng.chance(this.brain[1 - i].awaits('tool') * .7 + A.smart * ({ easy: 0, hard: .26 }[this.opt.level] ?? .14)) ? D_ * .19 : 0), /* they have learned to take their hands away */ u = Math.abs(pos.z) / (Math.abs(pos.z) + 7); return { x: pos.x + (X - pos.x) / u, z: -s * 7 }; }
    const D = this.court(1 - i).filter(p => !p.air && p.act.k !== 'blk'), free = q => Math.min(9, ...D.map(p => hyp(p.x - q.x, p.z - q.z))); if (['blast', 'sharp', 'bend'].includes(S.k)) return w; const C = S.k === 'fake' ? [[0, 4.2], [-2.2, 4.0], [2.2, 4.0], [0, 5.4]].map(([x, z]) => ({ x, z: -s * z })) : S.k === 'tip' ? [w, { x: clamp(w.x * .55, -4, 4), z: -s * 2.5 }, { x: clamp(w.x + (w.x > 0 ? -2.3 : 2.3), -4, 4), z: -s * 2.2 }] : (S.k === 'line' ? [5.4, 6.8, 8.2] : [4.2, 5.8, 7.6]).map(z => this.lane(h, S, pos, z));
    if (h.hg === 'o') return C[S.k === 'tip' || S.k === 'fake' ? 0 : 1]; const n = h.hg === 'p' ? .15 : .9; return C.map(q => [free(q) + this.rng.gauss() * n, q]).sort((a, b) => b[0] - a[0])[0][1];
  },
  // A hand that moves over in the air: the lane she was going to use closes, and the other one opens. Whoever waits a little longer sees it.
  slideBlock(h, shut) {
    const B = this.blk; if (!B || B.def === h.p.team || h.swung || Math.abs(h.pc.x) < 1.5 || !B.list.length || !['line', 'one', 'seam'].includes(h.wall)) return false; const now = h.wall === 'line' ? 'cross' : 'line'; if (shut && shut === now) return false;
    const b = B.list.slice().sort((p, q) => Math.abs((p.act.x ?? p.x) - h.pc.x) - Math.abs((q.act.x ?? q.x) - h.pc.x))[0], sg = Math.sign(h.pc.x), T = Math.max(.08, h.th - this.t - .02), X = now === 'cross' ? h.pc.x : h.pc.x - sg * .52; if (Math.abs(X - b.x) / T > 6.5) return false;
    b.act.x = b.act.tgt = X; if (b.air) b.vx = (X - b.x) / T; else this.go(b, X, b.z, 7, { face: 'net', arr: h.th - .3 }); h.wall = B.wall = now === 'cross' ? 'one' : 'line'; h.slid = true; this.emit('slide', { p: b, x: X }); return true;
  },
  // Which lane do their blockers shut? The one we like best, if they have seen enough of us.
  laneWall(L, wall, k, p, ax, sg, wing, f, inside, pl) {
    if (wall === 'closed' || wall === 'late' || !L.length) return wall; const B = this.brain[1 - pl.i], M = B.laneGuess(p.key), s = -this.teams[pl.i].s; if (!wing) { const d = M.d || (this.rng.chance(.5) ? 1 : -1); if (L.length < 2) L[0][1] = ax + d * s * .27; return wall; }
    if (!this.rng.chance(clamp(.42 + (M.k === 'cross' ? .52 : M.k === 'line' ? -.40 : 0) * M.sure, .05, .94))) return wall;
    const a = sg > 0 ? f.RF : f.LF, b = f.MF; L.length = 0; if (inside(a)) L.push([a, ax - sg * .54, 0, 1]); if (inside(b)) L.push([b, ax - sg * 1.10, 0, 1]); return L.length ? 'line' : wall;
  },
};
