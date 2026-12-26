// Down can launch a jump. Only a deliberate hold followed by a release
// can hit on the next beat. Never carry across players or other actions.
const threshold = .12;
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
  cancel() {
    if (this.hold) {
      delete this.hold.bt.load;
      delete this.hold.bt.bracing;
    }
    this.hold = null;
    this.paint(null);
  }
  check(m) {
    const h = this.hold;
    if (h && (m !== h.m || m.beat !== h.bt || h.bt.done || m.over ||
        (h.link && !h.bt.free && !h.bt.both && m.colour(h.bt) === 'b'))) this.cancel();
    return this.hold;
  }
  // Read the colour after the simulation advances. A late switch to a
  // blue tip must never invite the player to charge a red spike.
  show(m) {
    const h = this.check(m);
    if (!m?.beat || m.beat.done || m.over) return this.paint(null);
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
    if (this.check(m)) return false;
    const before = m.beat;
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
    const bt = m.beat;
    this.hold = {m, bt, b, id, link, receive:kind === 'brace', start:m.rt + sub, aim:{x:aim.x, y:aim.y},
      full:link ? null : duration(m.realLeft(bt) - sub)};
    this.show(m);
    return true;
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
    if (!h || h.id !== id) return;
    this.cancel();
    if (cancel) return;
    const k = this.power(h, sub);
    // Let a normal jump tap go without spending a second input. This
    // also leaves room to change to a tip or hit with a separate tap.
    if (h.link && (!k || (k < 1 && (m.rt + sub - h.start < .20 || m.realLeft(h.bt) - sub > m.win.o)))) return;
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
