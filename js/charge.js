// One physical input owns one beat. The game clock includes hit-stop but
// never advances in the pause menu. Only the final swing can be charged.
const threshold = .12;
export class Charge {
  constructor(press, paint) { this.press = press; this.paint = paint; }
  cancel() {
    if (!this.hold) return;
    delete this.hold.bt.load;
    this.hold = null;
    this.paint(null, 0);
  }
  check(m) {
    const h = this.hold;
    if (h && (m !== h.m || m.beat !== h.bt || h.bt.done || m.over)) this.cancel();
    return this.hold;
  }
  down(m, id, b, sub, aim) {
    if (this.check(m)) return false;
    const bt = m.beat, receive = bt?.kind === 'recv' && !bt.cover && !bt.out &&
      (m.dig?.spd >= 16 || m.dig?.special);
    const swing = bt?.kind === 'hit' && m.hit && (b === 'hit' || m.hit.float);
    if ((!receive && !swing) || bt.done || m.realLeft(bt) - sub <= .15) {
      this.press(b, sub);
      return false;
    }
    this.hold = {m, bt, b, id, receive, start:m.rt + sub, aim:{x:aim.x, y:aim.y},
      full:Math.min(.52, Math.max(.26, .84 * (m.realLeft(bt) - sub)))};
    return true;
  }
  power(h, sub) {
    const t = (h.m.rt + sub - h.start - threshold) / (h.full - threshold);
    return Math.min(1, Math.max(0, t));
  }
  up(m, id, sub, cancel = false) {
    const h = this.check(m);
    if (!h || h.id !== id) return;
    this.cancel();
    if (cancel) return;
    const k = this.power(h, sub);
    // A tap still uses the timestamp and stick from pointerdown.
    if (!k) this.press(h.b, h.start - m.rt, 0, h.aim);
    else this.press(h.b, sub, h.receive ? 0 : k);
  }
  tick(m, dt) {
    const h = this.check(m);
    if (!h) return;
    const k = this.power(h, 0), left = m.realLeft(h.bt);
    if (!h.receive) h.bt.load = k;
    if (h.receive && left <= dt && this.power(h, left) > 0) {
      this.cancel();
      this.press(h.b, left, this.power(h, left));
    } else if (k) this.paint(h, k);
  }
}
