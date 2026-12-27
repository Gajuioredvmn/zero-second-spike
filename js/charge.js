// A held spike follows a single approach, even if the set skips the
// jump prompt. Taps still use their original timestamp and direction.
const threshold = .12;
const spike = m => m?.state === 'set' && m.hit?.p && m.hit.opt !== 'SV' &&
  !m.hit.swung && m.isHuman(m.hit.p.team);
const serving = m => m?.state==='toss' && m.hit?.opt==='SV' &&
  m.hit.p && m.isHuman(m.hit.p.team) && !m.hit.swung;
const needsTip = (m, bt) => !bt.free && !bt.both && m.colour(bt) === 'b';
const duration = lead => Math.min(.52, Math.max(.26, lead - .12));
function mode(m, b, sub = 0) {
  const bt = m?.beat;
  if (!bt || bt.done || m.over) return;
  const receive = bt.kind === 'recv' && !bt.cover && !bt.out &&
    (m.dig?.spd >= 16 || m.dig?.special);
  const swing = bt.kind === 'hit' && m.hit && (b === 'hit' || m.hit.float);
  if ((receive || swing) && m.realLeft(bt) - sub > .15) return receive ? 'brace' : 'power';
}

export class Charge {
  constructor(press, paint) { this.press = press; this.paint = paint; }
  // Quick sets sometimes launch the hitter without a jump ring.
  waiting(m) {
    return !!(spike(m) && !m.over && !m.beat && !m.hit.jumped && !m.hit.whiff && m.hit.wall !== 'closed');
  }
  cancel() {
    if (this.run) delete this.run.hit.gather;
    this.run = null;
    if (this.hold) {
      delete this.hold.bt.load;
      delete this.hold.bt.bracing;
    }
    this.hold = null;
    this.paint(null);
  }
  check(m) {
    const run = this.run;
    if (run && (m !== run.m || m.over || m.hit !== run.hit || !(run.serve ? serving(m) : spike(m)) ||
        (m.beat && (m.beat.who !== run.hit.p || !['hit','jump'].includes(m.beat.kind) ||
          needsTip(m, m.beat))))) this.cancel();
    const h = this.hold;
    if (h && (m !== h.m || m.beat !== h.bt || h.bt.done || m.over ||
        ((h.link || h.spike) && needsTip(m, h.bt)))) this.cancel();
    return this.hold;
  }
  // Read the colour after the simulation advances. A late switch to a
  // blue tip must never invite the player to charge a red spike.
  show(m) {
    const h = this.check(m);
    if (this.run) return this.paint('hit', 'approach', 0, true);
    if (this.waiting(m)) return this.paint('hit', 'launch', 0);
    if (!m?.beat || m.beat.done || m.over) return this.paint(null);
    if (spike(m) && m.beat.kind === 'hit' && needsTip(m,m.beat)) return this.paint('tip','tip',0);
    const b = m.colour(m.beat) === 'b' ? 'tip' : 'hit';
    if (h) {
      if (h.b !== b && !h.bt.free && !h.bt.both) return this.paint(null);
      return this.paint(h.b, h.receive ? 'brace' : 'power', this.power(h, 0), true);
    }
    if (m.beat.kind === 'jump') return this.paint('hit', 'launch', 0);
    const kind = mode(m, b);
    this.paint(kind ? b : null, kind, 0);
  }
  down(m, id, b, sub, aim) {
    if (this.check(m) || this.run) return false;
    // The initial red press still tosses immediately. A finger kept
    // down can ride the toss, jump and strike without a second tap.
    if(b==='hit' && m.state==='serveWait' && m.isHuman(m.serving)){
      this.press(b,sub);
      if(!serving(m) || m.beat?.kind!=='jump') return false;
      this.run={m,hit:m.hit,id,start:m.rt+sub,serve:true};
      this.show(m);
      return true;
    }
    const before = m.beat;
    // A quick can have a short gap before the hitter takes off. At the
    // other extreme a high set can invite a press before the jump window.
    if (b === 'hit' && (spike(m) || serving(m)) && (this.waiting(m) || (before?.kind === 'jump' &&
        !before.done && m.realLeft(before) - sub > m.ringStart(before)))) {
      this.run = {m,hit:m.hit,id,start:m.rt+sub,serve:serving(m),bt:before};
      this.show(m);
      return true;
    }
    let kind = mode(m, b, sub), link = false;
    if (!kind) {
      const jump = before?.kind === 'jump' && b === 'hit';
      const float = m.state === 'serveWait' && b === 'tip' && m.isHuman(m.serving);
      this.press(b, sub);
      const next = m.beat;
      if (next?.kind !== 'hit' || next === before ||
          !(jump && before.who === next.who || float && m.hit?.float) ||
          (!next.free && !next.both && m.colour(next) === 'b')) return false;
      kind = 'power';
      link = true;
    }
    this.start(m, id, b, m.rt + sub, aim, link, kind === 'brace');
    this.show(m);
    return true;
  }
  start(m, id, b, start, aim, link, receive) {
    const bt = m.beat;
    this.hold = {m, bt, b, id, link, receive, start, aim:{x:aim.x, y:aim.y},
      serve:!receive && serving(m),
      spike:!receive && b === 'hit' && spike(m) && !needsTip(m,bt),
      full:link ? null : duration(m.realLeft(bt) + m.rt - start)};
  }
  power(h, sub) {
    // realLeft schedules a new beat on first use. Let the simulation
    // schedule the swing as usual before reading its deadline.
    const elapsed = h.m.rt + sub - h.start;
    if (elapsed <= threshold) return 0;
    h.full ??= duration(h.m.realLeft(h.bt) + h.m.rt - h.start);
    const t = (elapsed - threshold) / (h.full - threshold);
    return Math.min(1, Math.max(0, t));
  }
  up(m, id, sub, cancel = false) {
    const h = this.check(m);
    if (this.run?.id === id) {
      const {bt, start} = this.run;
      this.cancel();
      // The initial toss and a cancelled pointer are not jump taps.
      // For a fresh jump input, time a tap on down and a hold on release.
      if (!cancel && bt && bt === m.beat)
        this.press('hit', m.rt + sub - start <= threshold ? start - m.rt : sub);
      return;
    }
    if (!h || h.id !== id || h.committed) return;
    if (cancel) return this.cancel();
    const k = this.power(h, sub);
    // Releasing on the full flash can precede the contact window.
    // Keep that shot, with its direction already committed.
    if ((h.spike || h.serve) && k === 1 && m.realLeft(h.bt)-sub > Math.min(m.win.g, m.ringStart(h.bt))) {
      h.locked ??= {...m.stick};
      h.committed = true;
      return;
    }
    this.cancel();
    // Let a normal jump tap go without spending a second input. This
    // also leaves room to change to a tip or hit with a separate tap.
    if (h.link && (!k || (k < 1 && (m.rt + sub - h.start < .20 || m.realLeft(h.bt) - sub > m.ringStart(h.bt))))) return;
    // A tap still uses the timestamp and stick from pointerdown.
    if (!k) this.press(h.b, h.start - m.rt, 0, h.aim);
    else {
      // The gauge can finish between two frames. In that case commit
      // the most recent simulated direction, before a late release.
      const aim = !h.receive && k === 1 ? h.locked ?? {...m.stick} : undefined;
      this.press(h.b, sub, h.receive ? 0 : k, aim);
    }
  }
  tick(m, dt) {
    const h = this.check(m);
    const run = this.run;
    if (run) {
      const bt = m.beat;
      const age=m.rt+dt-run.start;
      if (age < threshold) return;
      // A held approach can start before the jump ring. This value
      // is visual only. The actual power clock starts after takeoff.
      run.hit.gather=Math.min(1,(age-threshold)/.19);
      if (!bt) return;
      if (bt.kind === 'jump') {
        const left = m.realLeft(bt);
        if (left > dt) return;
        this.press('hit', left, 0, m.stick, true);
      }
      delete run.hit.gather;
      this.run = null;
      if (m.beat?.kind !== 'hit' || m.beat.who !== run.hit.p || needsTip(m,m.beat)) return this.cancel();
      this.start(m,run.id,'hit',m.rt,m.stick,true,false);
      return;
    }
    if (!h) return;
    if (!h.receive) {
      // The game copies live input into m.stick before each tick. Latch
      // the sample on the frame that fills the gauge, never the raw stick.
      const k = this.power(h, dt);
      h.bt.load = k;
      if (k === 1) {
        h.locked ??= {x:m.stick.x, y:m.stick.y};
        Object.assign(m.stick, h.locked);
      }
      // Give manual releases the centre of the ring. A finger still
      // down just past centre commits once, at most a good, never perfect.
      if ((h.spike || h.serve) && k > 0 && m.rt + dt - h.start >= .20) {
        const left = m.realLeft(h.bt);
        const due = left + (h.committed ? 0 : m.win.p * .55);
        if (due <= dt) {
          this.cancel();
          this.press(h.b, due, k, h.locked || m.stick, true);
        }
      }
    } else {
      const left = m.realLeft(h.bt);
      h.bt.bracing = this.power(h, dt);
      if (left <= dt && this.power(h, left) > 0) {
        this.cancel();
        this.press(h.b, left, this.power(h, left));
      }
    }
  }
}
