// All times here are AudioContext seconds. Replays, hit stop and the
// simulation clock can slow down without stretching a recorded word.
const GAP = .10;
export class MatchMix {
  constructor(ctx, gain, master) {
    this.ctx = ctx;
    this.lines = [];
    // Downstream of the whole hall, including one-shot cheers and stings.
    // The existing pre-hit hush and music switch still own their own gains.
    this.bed = gain(1, master);
    this.effects = gain(1, master);
    // Level the announcer separately. Short consonants and quiet line
    // endings need to survive a phone speaker without limiting the rally.
    const level = ctx.createDynamicsCompressor();
    level.threshold.value = -18;
    level.knee.value = 9;
    level.ratio.value = 2.8;
    level.attack.value = .004;
    level.release.value = .085;
    level.connect(master);
    const presence = ctx.createBiquadFilter();
    presence.type = 'peaking';
    presence.frequency.value = 2350;
    presence.Q.value = .90;
    presence.gain.value = 3.5;
    presence.connect(level);
    const rumble = ctx.createBiquadFilter();
    rumble.type = 'highpass';
    rumble.frequency.value = 80;
    rumble.Q.value = .70;
    rumble.connect(presence);
    this.pa = gain(1.05, rumble);
  }
  // Leave room between voices. Only an announcement can wait for a gap.
  next(start, duration) {
    let t = start;
    for (const w of this.lines) {
      if (t + duration + GAP <= w.start) break;
      t = Math.max(t, w.end + GAP);
    }
    return t;
  }
  add(kind, src, start, duration) {
    const now = this.ctx.currentTime;
    this.lines = this.lines.filter(w => w.end > now);
    this.lines.push({kind, src, start, end:start+duration});
    this.lines.sort((a,b) => a.start-b.start);
    this.automate(now);
  }
  automate(now) {
    const bed = this.bed.gain, fx = this.effects.gain;
    for (const g of [bed, fx]) {
      g.cancelScheduledValues(now);
      g.setTargetAtTime(1, now, .11);
    }
    for (const {kind,start,end} of this.lines) {
      const at = Math.max(now, start-.055), pa = kind==='pa' || kind==='intro';
      bed.setTargetAtTime(pa ? .14 : .54, at, .022);
      bed.setTargetAtTime(1, end, .16);
      if (pa) {
        fx.setTargetAtTime(.81, at, .025);
        fx.setTargetAtTime(1, end, .09);
      }
    }
  }
  clear(all) {
    const now = this.ctx.currentTime;
    this.lines = this.lines.filter(w => {
      if (w.end <= now) return false;
      // "Play" is announced just before the first new-rally event.
      if (!all && w.kind==='intro') return true;
      if (w.kind!=='player') w.src.stop();
      return false;
    });
    this.automate(now);
  }
}
