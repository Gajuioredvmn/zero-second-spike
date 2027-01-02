import { MatchMix } from './match-mix.js';
import { CourtVoice } from './court-voice.js';
import { was } from './config.js';
// Sound: recorded instruments, a hall full of voices and court noises, played from three sprites and four music stems.
// Files: sfx (court), voice (announcer and coaches), stand (crowd, chants, endings), m_* (music, all in step at 172 bpm).
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a), DIR = 'assets/snd/';
const FILE = { voice: 'voice7', sfx: 'sfx3', drama: 'drama2', bench: 'bench4' }; // renamed whenever the sprite changes, so an old copy can never meet a new index
const BPM = 172, BAR = 240 / BPM, CLICK = .05;

export class Sound {
  constructor() { this.calls = new CourtVoice(this); this.on = true; this.music = true; this.ctx = null; this.raw = {}; this.buf = {}; this.off = {}; this.last = {}; this.loops = {}; this.g = {}; this.live = 0; this.pos = 0; this.rate = 1; this.want = {}; this.scene = 'title'; this.busy = {}; this.home = 'gale'; this.away = 'iron'; this.pull = 0; }
  // fetching starts at once, decoding after the first tap
  load() { if (this.idx) return; this.idx = fetch(DIR + 'index10.json').then(r => r.json()).then(j => this.ix = j).catch(() => null); this.queue = ['sfx', 'palm1', 'grip1', 'voice', 'stand', 'five1', 'm_title', 'drama', 'm_base', 'm_band', 'm_lead']; let p = this.idx; for (const n of this.queue) { p = p.then(() => fetch(DIR + (FILE[n] || n) + (n === 'palm1' || n === 'five1' ? '.wav' : '.mp3'))).then(r => r.ok ? r.arrayBuffer() : null).then(b => { this.raw[n] = b; this.decode(n); }).catch(() => {}); } }
  // the lines of the substitutes, the coach in a time-out and the practice court: fetched only when one of these is about to be used
  more() { if (this.moreP) return this.moreP; return this.moreP = Promise.resolve(this.idx).then(() => fetch(DIR + FILE.bench + '.mp3')).then(r => r.ok ? r.arrayBuffer() : null).then(b => { this.raw.bench = b; this.lc = null; this.decode('bench'); }).catch(() => { this.moreP = null; }); }
  start() { // must be called from a tap
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume?.(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} const c = this.ctx = new C({ latencyHint: 'interactive' }); c.resume?.();
    const G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }; const lim = c.createDynamicsCompressor(); lim.threshold.value = -7; lim.knee.value = 5; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .12; lim.connect(G(.90, c.destination)); // the compressor adds loudness of its own; this keeps the tips of the hits whole
    this.master = G(this.on ? 1 : 0, lim); this.mix = new MatchMix(c, G, this.master);
    this.sfx = G(1.08, this.mix.effects);
    // Give the short hand transient priority over the cut, charge and
    // heartbeat accents. Leave the timing cue, shoes and voices alone.
    this.accents = G(.70, this.sfx);
    // Only shoe noise falls away at the top of the jump. Calls, timing
    // cues and the arm swing keep their own attack.
    this.shoes = G(1, this.sfx);
    this.vox = G(.78, this.master); this.house = G(1, this.mix.bed); this.hall = G(1, this.house); this.stand = G(.66, this.hall); this.bedG = G(1, this.hall); this.bedF = c.createBiquadFilter(); this.bedF.type = 'lowpass'; this.bedF.frequency.value = 19000; this.bedF.Q.value = .5; this.bedF.connect(this.bedG); this.crowd = G(.50, this.bedF); this.mus = G(this.music ? .47 : 0, this.bedF); this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 19000; this.lp.Q.value = .4; this.duckG = G(1, this.lp); this.lp.connect(this.mus); this.load(); for (const n in this.raw) this.decode(n);
  }
  decode(n) { const b = this.raw[n]; if (!b || !this.ctx || this.buf[n]) return; this.raw[n] = null; const ok = q => { this.buf[n] = q; if (n[0] !== 'm') { const d = q.getChannelData(0), m = Math.min(d.length, q.sampleRate * .3 | 0); let i = 0; while (i < m && Math.abs(d[i]) < .35) i++; this.off[n] = i < m ? i / q.sampleRate - CLICK : 0; } this.loopsOn(n); }; let c = this.ctx; if (n === 'voice' || n === 'bench' || n === 'stand') try { c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, n === 'stand' ? 32000 : 24000); } catch (e) {} /* half the memory, same sound */ const copy = c === this.ctx ? null : b.slice(0), p = c.decodeAudioData(b, ok, () => { if (copy) this.ctx.decodeAudioData(copy, ok, () => {}); }); p?.catch?.(() => {}); }
  setOn(v) { this.on = v; if (this.ctx) this.master.gain.setTargetAtTime(v ? 1 : 0, this.ctx.currentTime, .03); }
  setMusic(v) { this.music = v; if (this.ctx) this.mus.gain.setTargetAtTime(v ? .47 : 0, this.ctx.currentTime, .05); }
  ok() { return this.ctx && this.ctx.state === 'running'; }
  // A short air intake follows real pressure. Fade on cancellation too.
  windUp(k, brace = false) {
    if (!k && !this.wind) return;
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime;
    if (!k) {
      const {source, gain} = this.wind;
      gain.gain.setTargetAtTime(0, t, .009);
      source.stop(t + .05);
      this.wind = null;
      return;
    }
    if (!this.wind) {
      const span = this.has('sfx', 'whoosh_0');
      if (!span || !this.ok()) return;
      const source = c.createBufferSource(), gain = c.createGain();
      source.buffer = this.buf.sfx;
      source.connect(gain).connect(this.sfx);
      gain.gain.value = 0;
      source.playbackRate.value = .56;
      source.start(t, Math.max(0, span[0] + this.off.sfx), span[1]);
      this.wind = {source, gain};
    }
    const {source, gain} = this.wind;
    source.playbackRate.setTargetAtTime(.56 + k * (brace ? .50 : 1.08), t, .022);
    gain.gain.setTargetAtTime((brace ? .30 : .58) * Math.sqrt(k), t, .018);
  }
  // --- one-shots ---
  has(f, k) { return this.buf[f] && this.ix?.[f]?.[k]; }
  play(f, k, v = 1, o = {}) {
    if (this.empty && f === 'stand' && !o.to) return 0; if (f === 'voice' && !this.ix?.voice?.[k] && this.ix?.bench?.[k]) f = 'bench'; if (!this.ok()) return 0; const e = o.take?.span || this.has(f, k); if (!e || this.live > 40 && !o.must) return 0;
    const c = this.ctx, t = c.currentTime + (o.at || 0), r = (o.rate || 1) * (o.fix ? 1 : this.rate < .8 ? .82 : 1);
    const speech = f === 'voice' || f === 'bench', pa = speech && k.startsWith('pa_');
    if (speech && this.mix.next(t, e[1] / r) > t + .001) return 0;
    if (speech && this.ix.txt?.[k]) this.onHear?.(k);
    const s = c.createBufferSource(), g = c.createGain();
    s.buffer = o.take?.buf || this.buf[f]; s.playbackRate.value = r;
    g.gain.value = f === 'sfx' && /^(step_|squeak_|whoosh|swish)/.test(k) ? v * .78 : v;
    if (f==='drama' && k.startsWith('wall_')) {
      // Only the opening swell. Both wall takes have a second, metallic
      // impact at 400 ms even if nobody touches the ball.
      g.gain.setTargetAtTime(0,t+.19,.025);
    }
    if (f==='sfx' && k==='boom') {
      // Charge, tier 2 and the finishing shot can all request the SAME
      // one-second sample during one impact. Keep one low tail at the
      // strongest requested level, leaving the palm transient up front.
      const prev=this.thump;
      const level=Math.min(.66,v);
      if (prev && t>=prev.at && t-prev.at<.070) {
        if (level>prev.level) {
          prev.level=level;
          prev.gain.setTargetAtTime(level,t,.006);
        }
        return prev.end-t;
      }
      if (prev && t<prev.end) this.releaseTail(prev,t);
      this.thump={gain:g.gain,at:t,level,end:t+e[1]/r};
      g.gain.value=level;
      g.gain.setTargetAtTime(0,t+.092,.093);
    }
    if (f==='sfx' && /^spike[012]_/.test(k)) {
      this.palm={gain:g.gain,at:t,end:t+e[1]/r};
    }
    const shoes=f==='sfx' && /^(step_|squeak_|land_|jump_)/.test(k);
    const accent=f==='drama' || (f==='sfx' && /^(heart|slowin|slowout|charge|riser|dive)$/.test(k));
    const to = (accent && this.accents) || o.to || (shoes && this.shoes) || (pa ? this.mix.pa : speech ? this.vox : f === 'sfx' ? this.sfx : this.stand);
    if(this.accents && f==='sfx' && o.must && /^(palm$|set_|dig_|bump_|spike[012]_|stuff$|block_)/.test(k)){
      // Schedule on the audio clock so a second, delayed block keeps
      // the first palm's dip. Covers accents queued before the judge too.
      const a=this.accents.gain;
      a.cancelScheduledValues(t);
      a.setTargetAtTime(.09,t,.002);
      a.setTargetAtTime(.70,t+.085,.049);
    }
    if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(o.pan, -1, 1); g.connect(p).connect(to); } else g.connect(to); let n = s; if (o.lp) { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = o.lp; s.connect(b); n = b; } n.connect(g); s.start(t, Math.max(0, e[0] + (o.take?.delta ?? this.off[f])), e[1]);
    if (speech) this.mix.add(pa ? (k === 'pa_start' ? 'intro' : 'pa') : 'staff', s, t, e[1] / r);
    this.live++; s.onended = () => { this.live--; }; return e[1] / r;
  }
  any(f, base, n, v, o) { let i = Math.random() * n | 0; if (n > 1 && i === this.last[base]) i = (i + 1) % n; this.last[base] = i; return this.play(f, base + i, v, o); }
  s(k, v, o) { return this.play('sfx', k, v, o); }
  // The swipe and the closing palms are different regions of one
  // foley file. A serve input can interrupt either hand at any time.
  turnBall(turn,pan=0) {
    const old=this.rubbing, c=this.ctx, buf=this.buf.grip1;
    const phase=turn?.phase;
    if(old && (!turn || phase>=.965 || phase<old.phase)){
      const t=c.currentTime;
      old.gain.cancelScheduledValues(t);
      old.gain.setTargetAtTime(0,t,.005);
      old.source.stop(t+.026);
      this.rubbing=null;
      if(phase>=.965)this.s('grip_stop',.92,{pan,fix:true,take:{buf,span:[1,.217],delta:0}});
    }
    if(!buf || !this.ok() || !(phase>0 && phase<.965))return;
    const t=c.currentTime;
    if(!this.rubbing){
      const source=c.createBufferSource(), env=c.createGain();
      source.buffer=buf;
      source.connect(env);
      if(c.createStereoPanner){
        const p=c.createStereoPanner();
        p.pan.value=clamp(pan,-1,1);
        env.connect(p).connect(this.sfx);
      }else env.connect(this.sfx);
      // Join an already moving ball at its current place after pause.
      // Shorter opening spins end sooner at the same surface speed.
      // Do not raise their pitch or play the stop baked into the tail.
      const rate=.79/Math.max(.74,turn.duration);
      const offset=phase*turn.duration*rate;
      source.playbackRate.value=rate;
      env.gain.value=0;
      source.start(t,offset,.91-offset);
      this.rubbing={source,gain:env.gain};
    }
    const swipe=this.rubbing;
    swipe.phase=phase;
    const volume=clamp(turn.speed/29,0,1);
    swipe.gain.setTargetAtTime(.98*volume,t,.009);
  }
  releaseTail(tail,now) {
    if(!tail || now<tail.at || now>=tail.end) return;
    tail.gain.cancelScheduledValues(now);
    tail.gain.setTargetAtTime(0,now,.024);
    tail.end=now;
  }
  // Leave court sounds, calls and timing cues on their own buses. A short
  // automatic release also covers missed swings, skipping and pause.
  beforeStrike(h, t, speed) {
    if (!this.ok() || !h || h===this.gathered || h.opt==='SV' || h.opt==='D' || h.tip) return;
    const left=(h.th-t)/clamp(speed,.2,1.4);
    if (!(left>0 && left<=.16)) return;
    this.gathered=h;
    const g=this.hall.gain, now=this.ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setTargetAtTime(h.opt==='Q'?.28:.15,now,.026);
    g.setTargetAtTime(1,now+left+.024,.07);
    if(this.shoes) {
      const feet=this.shoes.gain;
      feet.cancelScheduledValues(now);
      feet.setTargetAtTime(.28,now,.023);
      feet.setTargetAtTime(1,now+left+.045,.065);
    }
  }
  duck(a, hold = .12, rel = .22) { if (!this.ok()) return; const g = this.bedG.gain, t = this.ctx.currentTime, back = this.deep(this.brD || 0); g.cancelScheduledValues(t); g.setTargetAtTime(Math.min(back, 1 - a), t, .007); g.setTargetAtTime(back, t + hold, rel); }
  // The hall holds its breath: from the moment she leaves the floor until somebody's hand meets the ball, music and stands sink away behind a closing door. d: how deep, 0..1
  deep(d) { return Math.pow(10, -1.15 * d); }
  breath(d = 0, tc) {
    if (!this.ok()) return; const t = this.ctx.currentTime, g = this.bedG.gain, f = this.bedF.frequency, was = this.brD || 0; d = clamp(d, 0, 1); if (!d && !was) return; this.brD = d; this.brT = d ? performance.now() + 2400 : 0;
    g.cancelScheduledValues(t); f.cancelScheduledValues(t); g.setTargetAtTime(this.deep(d), t, tc ?? (d ? .06 : .20)); f.setTargetAtTime(d ? 19000 * Math.pow(420 / 19000, Math.min(1, d * 1.15)) : 19000, t, d ? .05 : .04);
  }
  // Unvoiced air through two moving bands. The burst of air follows
  // the palm transient, leaving the original player's voice untouched.
  inhale(v=1, deep=false) {
    this.airSound(v,deep ? .73 : .38,false);
  }
  exhale(v,duration) {
    this.airSound(v,Math.min(1.34,duration),true);
  }
  airSound(v,duration,out) {
    if(!this.ok() || !this.on || !(duration>0 && v>0)) return;
    const c=this.ctx, t=c.currentTime+(out ? .073 : .016);
    if(!this.nzL){
      const b=this.nzL=c.createBuffer(1,Math.ceil(c.sampleRate*1.44),c.sampleRate);
      const d=b.getChannelData(0);
      for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
    }
    const src=c.createBufferSource(), env=c.createGain();
    src.buffer=this.nzL;
    const band=(from,to,q,weight)=>{
      const f=c.createBiquadFilter(), g=c.createGain();
      f.type='bandpass';
      f.Q.value=q;
      f.frequency.setValueAtTime(from,t);
      f.frequency.exponentialRampToValueAtTime(to,t+duration);
      g.gain.value=weight;
      src.connect(f).connect(g).connect(env);
    };
    if(out) {
      band(1250,565,1.68,.86);
      band(3020,1580,2.3,.36);
    } else {
      band(1350,2980,1.28,.83);
      band(640,1150,1.63,.37);
    }
    const level=v*(out ? .145 : .17)*(this.mix.next(t,.3)>t ? .35 : 1);
    const g=env.gain;
    g.setValueAtTime(.0001,t);
    g.linearRampToValueAtTime(.66*level,t+duration*(out ? .045 : .32));
    g.linearRampToValueAtTime(level,t+duration*(out ? .115 : .65));
    g.linearRampToValueAtTime(level*(out ? .43 : .78),t+duration*(out ? .53 : .81));
    g.exponentialRampToValueAtTime(.0001,t+duration);
    env.connect(this.sfx);
    src.start(t);
    src.stop(t+duration);
  }
  // --- court ---
  // A replay repeats the live impact. Leave the first hit alone, but
  // tuck its echo under a call already playing or about to start.
  replayImpact(kind) {
    const now=this.ctx?.currentTime || 0;
    const level=this.mix && this.mix.next(now,.34)>now ? .16 : 1;
    if(kind==='land') this.floor(.56,0,level);
    else if(kind==='chase') this.spike(.48,1,0,level);
    else this.spike(1,2,0,level);
  }
  spike(p = .8, tier = 0, pan = 0, level = 1) { const t = clamp(tier, 0, 2) | 0; this.any('sfx', `spike${t}_`, 3, level * (.55 + .5 * p), { pan: pan * .6, rate: rnd(.97, 1.04), must: 1 }); if (tier > 1) this.s('boom', level * (.42 + .2 * (tier - 1)), { must: 1 }); this.duck([.72, .86, .94][t], .10 + .07 * t, .16 + .06 * t); }
  bump(p = .5, pan = 0, grade) {
    if (p > .68) {
      this.any('sfx', 'dig_', 3, .5 + .55 * p, { pan: pan * .6, rate: rnd(.97, 1.03), must: 1 });
      this.duck(.70, .10, .16);
    } else {
      const take=this.palmTake(grade), rate=rnd(.96,1.04);
      this.any('sfx','bump_',4,(.5+.7*p)*(take ? .79 : 1),
        {pan:pan*.6,rate:take?1:rate,fix:!!take,take,must:1});
    }
  }
  setT(pan = 0, grade) {
    const take=this.palmTake(grade), rate=rnd(.96,1.04);
    this.any('sfx','set_',4,take ? .53 : .85,{pan:pan*.6,rate:take?1:rate,fix:!!take,take,must:1});
  }
  floor(p = .8, pan = 0, level = 1) { this.any('sfx', 'floor_', 3, level * (.35 + .75 * p), { pan: pan * .6, rate: rnd(.96, 1.03), must: 1 }); if (p > .5) this.duck(.92, .16, .20); }
  bounce(p, pan = 0) { this.any('sfx', 'bounce_', 3, .9 * p, { pan: pan * .6, rate: rnd(.95, 1.08) }); }
  block(p = 1, pan = 0, at = 0) {
    // Let the second pair of hands be audible even on very short hits.
    // Keep this out of the voice and quiet-section gain envelopes.
    if(this.ok()) {
      const now=this.ctx.currentTime+at;
      this.releaseTail(this.palm,now);
      this.releaseTail(this.thump,now);
      this.lastBlock=now;
    }
    if (p >= 1) {
      this.s('stuff', at ? .80 : .95, { pan: pan * .5, must: 1, at });
      this.duck(.90, .13+at, .16);
    } else {
      this.any('sfx', 'block_', 3, .9, { pan: pan * .5, must: 1, at });
      this.duck(.72, .10+at, .16);
    }
  }
  net(pan = 0) { this.any('sfx', 'net_', 2, .9, { pan: pan * .6 }); }
  squeak(p = 1, pan = 0) { const t = performance.now(); if (t - (this.sq || 0) < 170) return; this.sq = t; this.any('sfx', 'squeak_', 8, rnd(.45, 1) * p, { pan: pan * .7, rate: rnd(.88, 1.16) }); }
  approach(u,pan=0) {
    // The long stride lands with weight. The close is shorter and
    // ends with a single squeak, leaving the contact itself clear.
    this.stepS(u<.4 ? .38 : u<.7 ? .55 : u<.87 ? .94 : .68,pan);
    if(u>=.87) this.squeak(.84,pan);
  }
  stepS(p = .5, pan = 0) { this.any('sfx', 'step_', 4, p * rnd(.8, 1.1), { pan: pan * .7, rate: rnd(.92, 1.1) }); }
  jump(pan = 0) { this.any('sfx', 'jump_', 2, .85, { pan: pan * .6, rate: rnd(.96, 1.05) }); }
  land(p = .7, pan = 0) { this.any('sfx', 'land_', 2, p, { pan: pan * .6, rate: rnd(.95, 1.06) }); }
  dive(pan = 0) { this.s('dive', .9, { pan: pan * .6 }); }
  clap(pan = 0) {
    // High fives can happen several times in one huddle. They have no
    // air resonance and never borrow a setter's contact, even offline.
    const buf=this.buf.five1;
    if(!buf) {
      if(this.has('sfx','clap_0'))this.any('sfx','clap_',2,.65,{pan:pan*.5,fix:1});
      return;
    }
    let i=Math.random()*4|0;
    if(i===this.last.five)i=(i+1)%4;
    this.last.five=i;
    this.s('clap_'+i,.63,{pan:pan*.5,fix:1,take:{buf,span:[i*.112,.112],delta:0}});
  }
  whoosh(p = .5, up = false) { this.s(up ? 'whoosh_2' : p > .5 ? 'whoosh_1' : 'whoosh_0', .4 + .8 * p, { fix: 1 }); }
  swish(p = .6, pan = 0) { this.any('sfx', 'swish_', 2, p, { pan: pan * .6, rate: rnd(.92, 1.1) }); }
  // A late change of line needs its own cue before the player commits.
  // Keep this quiet brush of air distinct from the ensuing palm contact.
  shiftCue(pan = 0) {
    this.s('swish_0', .5, {fix:1, rate:1.25, pan:pan*.52, must:1});
  }
  slow() { this.s('slowin', .85, { fix: 1 }); } slowEnd() { this.s('slowout', .8, { fix: 1 }); }
  charge() { this.s('charge', .95, { fix: 1, must: 1 }); } boom(v = 1) { this.s('boom', v, { fix: 1, must: 1 }); this.duck(.6, .35, .4); } riser(v = .8) { this.s('riser', v, { fix: 1 }); }
  heart(v = 1) {
    // A lock-on and a timing beat may start on the same audio quantum.
    if(!this.ok() || this.ctx.currentTime-this.lastPulse<.095)return;
    if(this.s('heart',v,{fix:1,must:1}))this.lastPulse=this.ctx.currentTime;
  }
  // a camera: the mirror goes up, the mirror comes down
  shutter() { if (!this.ok()) return; const c = this.ctx, t = c.currentTime; if (!this.nz) { const b = this.nz = c.createBuffer(1, Math.floor(c.sampleRate * .06), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / d.length * 7); } for (const [at, f, v] of [[0, 3400, .55], [.062, 2300, .42], [.085, 5200, .25]]) { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nz; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 1.1; g.gain.value = v; s.connect(b).connect(g).connect(this.sfx); s.start(t + at); } }
  // the signature moments: a wall that rises, a brush stamp, the soul spike, somebody faster than the eye
  big(k, v = 1, o = {}) { return this.play('drama', k, v, { to: this.sfx, fix: 1, must: 1, ...o }); }
  wall(v = 1) {
    if(!this.ok())return;
    // The hands supply the impact. Keep a softer swell behind the block,
    // and a distinct warning when the blockers are still rising.
    const delay=this.lastBlock-this.ctx.currentTime;
    const blocked=delay>-.06;
    const k=v>=1?'wall_0':'wall_1', span=this.has('drama',k);
    const at=blocked ? .048+Math.max(0,delay) : 0;
    if(span)this.big(k,(blocked ? .20 : .38)*v,{at,take:{buf:this.buf.drama,span:[span[0],Math.min(span[1],.36)]}});
    else if(!blocked)this.s('whoosh_1',.45*v,{fix:1});
    if(!blocked)this.duck(.42,.23,.29);
  }
  // The heat meter can advance on the very same input as a save.
  // Keep its ink animation but leave this onset to the ball.
  stamp(n) {
    if(!this.ok() || this.ctx.currentTime-this.cleanTap<.16)return;
    if(!this.big('stamp_'+clamp(n,1,4),n===4 ? .42 : .3))this.chain(n);
  }
  // This is the ball leaving the hand, often two seconds after the
  // actual contact. Do not fire a second impact or a delayed wall hit.
  soul(art,pan=0) {
    const quick=art==='flash'||art==='line';
    this.s(quick?'swish_1':'whoosh_1',quick ? .50 : .44,{fix:1,pan:pan*.45,rate:quick?1.12:1});
  }
  // The former quick-attack cue ends in a knock right after the
  // setter's contact. Only the two actual touches should sound solid.
  zero() {
    this.s('swish_1',.31,{fix:1,rate:1.14,to:this.accents});
  }
  // A swing before the ring has no ball to hit.
  whiff() {
    this.s('whoosh_1',.29,{fix:1,rate:1.28,must:1});
  }
  shatter() { this.big('shatter', .7); }
  hush(on) { if (!this.ok()) return; const t = this.ctx.currentTime; for (const [q, v] of [[this.stand.gain, .66], [this.crowd.gain, .50]]) { q.cancelScheduledValues(t); q.setTargetAtTime(on ? .06 : v, t, on ? .10 : .02); } this.quietT = on ? performance.now() + 2600 : 0; } // the hall holds its breath
  // Six isolated 112 ms palm contacts. Rotate within the chosen strength
  // without drawing extra random numbers from the match.
  palmTake(grade) {
    const buf=this.buf.palm1;
    if(!buf || !['o','g','p'].includes(grade))return;
    const prev=this.last.palms??={};
    const pair=grade==='p'?[0,4]:grade==='g'?[1,3]:[2,5];
    const i=prev[grade]===pair[0]?pair[1]:pair[0];
    prev[grade]=i;
    return {buf,span:[i*.112,.112],delta:0};
  }
  tick(g, beat) {
    if(g==='b')return this.s('bad',.8,{fix:1});
    if(!this.ok() || !['o','g','p'].includes(g))return;
    this.cleanTap=this.ctx.currentTime;
    // Pressing just before contact must not sound like a second hit.
    // The court event carries the sound even when the ball arrives later.
    if(beat==='recv' || beat==='set' || beat==='hit')return;
    const take=this.palmTake(g);
    const i=g==='p'?2:g==='g'?1:0;
    if(take)return this.s('palm',[.19,.22,.25][i],{fix:1,take,must:1});
    return this.s(['set_1','bump_0','spike0_2'][i],[.19,.20,.17][i],{fix:1,must:1});
  }
  chain(n) {
    if(!this.ok() || this.ctx.currentTime-this.cleanTap<.16)return;
    this.tick(n>=2?'p':'g');
  }
  // Keep the two lead-in beats distinct from the actual palm strike.
  // Same clock and spacing as the timing ring, without the square-wave click.
  tok(n, at = 0, v = 1) {
    if (!this.ok() || v<=0) return;
    const c=this.ctx, t=c.currentTime+Math.max(0,at);
    const o=c.createOscillator(), g=c.createGain();
    o.type='sine';
    o.frequency.setValueAtTime(n>1 ? 340 : 440,t);
    o.frequency.exponentialRampToValueAtTime(n>1 ? 233 : 311,t+.037);
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(.17*v,t+.002);
    g.gain.exponentialRampToValueAtTime(.0001,t+.058);
    o.connect(g).connect(this.sfx);
    o.start(t);
    o.stop(t+.061);
  }
  tap() { this.s('tap', .9, { fix: 1 }); } go() { this.s('go', .95, { fix: 1 }); } card(v = .8) { this.s('card', v, { fix: 1 }); }
  whistle(long) { this.s(long ? 'whistle_l' : 'whistle_s', .62, { fix: 1, pan: .25, must: 1 }); } whistleEnd() { this.s('whistle_e', .7, { fix: 1, pan: .25, must: 1 }); }
  // --- voices ---
  // Staff clips are indexed by kind and speaker.
  lines(k, who) { const C = this.lc = this.lc || {}, q = who ? `${k}_${who}_` : k + '_'; if (!C[q] && this.ix?.voice) C[q] = [...Object.keys(this.ix.voice), ...(this.moreP ? Object.keys(this.ix.bench || {}) : [])].filter(n => n.startsWith(q)); return C[q] || []; }
  // Player clips are never borrowed from another member of the team.
  speak(k, p, o = {}) { return this.calls.call(k,p,o); }
  captain(v, p) { return this.calls.captain(v,p); }
  // what the mouth does during a line: a vowel and a loudness every 60 ms
  lip(n) { const t = this.ix?.lip?.[n], C = this.lipC = this.lipC || {}; if (!t) return null; return C[n] = C[n] || (t.match(/../g) || []).map(q => [q[0], +q[1] / 9]); }
  // shouts from the bench: go, good, bad
  coach(kind, who, o = {}) { const t = performance.now(); if (!this.ok() || t < (this.busy.c || 0)) return null; const L = this.lines('coach' + kind, who); if (!L.length) return null; const S = this.saidL = this.saidL || {}, F = L.filter(q => q !== S[kind + who]), n = (F.length ? F : L)[Math.random() * (F.length || L.length) | 0]; S[kind + who] = n; const d = this.play('voice', n, o.v || .55, { pan: o.pan ?? -.45, fix: 1, at: o.at, lp: 9000 }); if (!d) return null; this.busy.c = t + ((o.at || 0) + d) * 1000 + 900; return { d, lip: this.lip(n) }; }
  // The referee points half a second after the whistle. If the player
  // is still responding to a miss, wait until the short reply ends.
  announcePoint({win, why, by, score}, away) {
    const team = 'pt_' + (win ? away : this.home);
    const first = score[0] + score[1] === 1;
    const special = why === 'ace' || why === 'stuff';
    // On a run, alternate the team call with the actual scorer's number
    // and name. An opponent's fault must never credit the wrong player.
    const name = !first && this.lastPoint === team && by?.team === win;
    const call = special ? why : name ? 'nm_' + by.key : team;
    const end = this.pa(call, .40);
    if (end) {
      this.lastPoint = call;
      return end;
    }
    // Substitute and libero names live in the later-loading bench bank.
    if (call !== team) {
      this.lastPoint = team;
      return this.pa(team, .40);
    }
    return 0;
  }
  pa(k, at = 0) {
    if (!this.ok()) return 0;
    k = k.replace(/(gale|iron|bolt|tide|beat|pine|flare|crown)$/, id => was(id)); const name = 'pa_' + k;
    const take = this.arenaVoice && this.calls.announcement(name);
    const span = this.arenaVoice ? take?.span : this.has('voice', name) || this.has('bench', name);
    if (!span) return 0;
    const now = this.ctx.currentTime, delay = this.mix.next(now + at, span[1]) - now;
    if (delay > 4) return 0;
    const d = this.play('voice', name, take ? .83 : 1, { at: delay, fix: 1, must: 1, take });
    return d ? delay + d : 0;
  }
  // one recorded line, whatever it is; returns what the mouth does
  word(n, v = .9, at = 0) { const d = this.play('voice', n, v, { fix: 1, must: 1, at }); this.wordT = d; return d ? this.lip(n) || [] : null; }
  // --- stands ---
  // The chant sprites have two eight-beat calls. Their clocks are already
  // aligned with one another, even when the music switch is off.
  chantBeat() {
    if(!this.ok() || !this.buf.stand)return null;
    this.sync();
    return this.pos*BPM/60;
  }
  gallery(sections) {
    const now=this.ctx.currentTime, quiet=!!sections?.quiet;
    if(quiet!==this.held){
      this.held=quiet;
      const gain=this.house.gain;
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(quiet ? .023 : 1,now,quiet ? .034 : .025);
    }
    if(!sections)return;
    const id=sections.team ? sections.away : this.home;
    const l=this.loops['ch_'+id];
    if(l?.pan && (l.at===undefined || Math.abs(l.at-sections.pan)>.025)){
      l.at=sections.pan;
      l.pan.pan.setTargetAtTime(l.at,now,.065);
    }
  }
  pointCrowd(sections) {
    if(!this.ok() || this.empty)return;
    const {power,origin,winner,pan,bank}=sections;
    const near=origin*bank*pan;
    // Leave the floor transient uncovered. The answering bank and the
    // upper tiers are further away and reach the listener a little later.
    if(power>=.8){
      const end=power===1;
      this.play('stand','cheer_big',.93,{pan:near,rate:1.045,at:.052,fix:1,must:1});
      this.play('stand',end?'cheer_long':'cheer_mid',end?.98:.84,
        {pan:-near,at:.186,rate:.963,fix:1,must:1});
      this.play('stand','applause',.55,{pan:near*.33,at:.44,fix:1});
      this.pull=end?1.45:1.15;
    }else{
      this.play('stand','cheer_mid',.79,{pan:near*.72,at:.106,fix:1,rate:rnd(.96,1.04)});
      if(winner)this.play('stand','aww',.36,{pan:-near,at:.06,fix:1});
      this.pull=Math.max(this.pull,.66);
    }
  }
  roar(p = 1, o = {}) { const k = p > 1.2 ? 'cheer_long' : p > .7 ? 'cheer_big' : 'cheer_mid'; this.play('stand', k, clamp(.45 + .5 * p, 0, 1) * (o.v || 1), { rate: rnd(.96, 1.04), fix: 1, must: 1, at: o.at }); if (p > .7) this.play('stand', 'applause', .6 * (o.v || 1), { at: .7, fix: 1, rate: rnd(.95, 1.05) }); this.pull = Math.max(this.pull, p); }
  sigh(v = .7) { this.play('stand', 'aww', v, { fix: 1, rate: rnd(.96, 1.04) }); } ooh(v = .7) { this.play('stand', 'ooh', v, { fix: 1, rate: rnd(.96, 1.05) }); } gasp(v = .6) { this.play('stand', 'gasp', v, { fix: 1, rate: rnd(.96, 1.05) }); }
  // --- music and loops that run all the time, in step; only their volumes change ---
  loopsOn(n) { if (!this.ix) return; if (n === 'stand') for (const k of ['murmur', 'excite', 'ch_gale', 'ch_iron', 'ch_bolt', 'ch_crown']) this.loop(k, 'stand', this.ix.stand[k], k[0] === 'c' ? 1 : 0); if (n === 'm_title') this.loop(n, n, this.ix[n], 1); if (['m_base', 'm_band', 'm_lead'].includes(n)) { if (this.buf.m_base && this.buf.m_band && this.buf.m_lead) for (const k of ['m_base', 'm_band', 'm_lead']) this.loop(k, k, this.ix[k], 1); } }
  loop(k, f, e, synced) {
    if (this.loops[k] || !e) return; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf[f]; s.loop = true; const o = Math.max(0, e[0] + (f[0] === 'm' ? this.off.stand ?? this.off.sfx ?? 0 : this.off[f])); s.loopStart = o; s.loopEnd = o + e[1]; g.gain.value = 0; const pan=k.startsWith('ch_') && c.createStereoPanner ? c.createStereoPanner() : null;
    s.connect(g);
    if(pan)g.connect(pan).connect(this.crowd);
    else g.connect(f[0] === 'm' ? this.duckG : this.crowd);
    if (synced) { if (!this.t0) { this.t0 = c.currentTime + .08; this.pos = -.08; this.lastC = c.currentTime; } const at = c.currentTime + .06, ph = (((this.pos + (at - this.lastC) * this.rate) % e[1]) + e[1]) % e[1]; s.playbackRate.value = this.rate; s.start(at, o + ph); } else s.start(c.currentTime, o + Math.random() * e[1]); this.loops[k] = { s, g, pan, synced, v: 0 };
  }
  vol(k, v, tc = .18) { const l = this.loops[k]; if (!l || Math.abs(l.v - v) < .004) return; l.v = v; l.g.gain.setTargetAtTime(v, this.ctx.currentTime, tc); }
  sync() { const t = this.ctx.currentTime; if (this.lastC == null) this.lastC = t; const d = Math.max(0, t - this.lastC), R = this.rate, k = this.tc || .07, e = Math.exp(-d / k); this.ra = this.ra ?? R; this.pos += R * d + (this.ra - R) * k * (1 - e); this.ra = R + (this.ra - R) * e; this.lastC = t; }
  lag() { return this.ctx ? clamp(this.ctx.outputLatency || this.ctx.baseLatency || .02, 0, .16) : 0; }
  // seconds until the next beat is heard, plus the moment a thumb that moves with it needs to reach the glass; null when nothing is playing
  toBeat() { if (!this.ok() || !this.loops.m_base) return null; this.sync(); const B = 60 / BPM, lag = this.lag() + .03, d = (lag - this.pos) % B; return d < 0 ? d + B : d; }
  tempo(r, tc = .07) { if (this.rate === r) return; this.sync(); this.rate = r; this.tc = tc; const t = this.ctx.currentTime; for (const k in this.loops) { const l = this.loops[k]; if (l.synced) l.s.playbackRate.setTargetAtTime(r, t, tc); } }
  update(dt, m = {}) { // m: scene (title, intro, wait, toss, rally, point, over), heat 0..1, slow (muffled), drag (the tape itself runs slow: replays only, never while somebody has to press on the beat), streak (+us / -them), last (match point)
    if (this.quietT && performance.now() > this.quietT) this.hush(0); if (this.brT && performance.now() > this.brT) this.breath(0);
    if (!this.ok()) return; const c = this.ctx; this.sync(); this.pull = Math.max(0, this.pull - dt * .35); const S = m.scene || 'title', h = m.heat || 0, k = m.last ? 1 : 0;
    this.gallery(m.sections);
    this.tempo(m.drag ? .56 : 1, .07); if (!!m.slow !== !!this.wasSlow) { this.wasSlow = !!m.slow; this.lp.frequency.setTargetAtTime(m.slow ? 900 : 19000, c.currentTime, m.slow ? .05 : .06); }
    const V = { title: [.95, 0, 0, 0], intro: [0, .95, .75, .0], wait: [0, .85, k * .45, 0], toss: [0, .24, 0, 0], rally: [0, .58 + .30 * h, .46 + .36 * h, clamp(h * 1.15 - .12 + k * .30, 0, .86)], point: [0, .9, .72, .55], drill: [0, .92, .55 + .3 * h, clamp(h - .35, 0, .7)], over: [0, 0, 0, 0] }[S] || [0, 0, 0, 0], tc = S === 'toss' ? .10 : S === 'over' ? .25 : S === 'rally' ? .06 : .30;
    this.vol('m_title', V[0], .3); this.vol('m_base', V[1], tc); this.vol('m_band', V[2], tc); this.vol('m_lead', V[3], S === 'rally' ? .15 : tc);
    const demo = S === 'title', st = m.streak || 0, chant = S === 'wait' || S === 'rally' && h > .30 || S === 'intro'; this.vol('murmur', this.empty ? 0 : demo ? .30 : S === 'toss' ? .20 : S === 'rally' ? .24 + .14 * h : .55, .3); this.vol('excite', demo || this.empty ? 0 : clamp(h * .55 + this.pull * .5 + (k ? .12 : 0), 0, .8) * (S === 'toss' ? .2 : 1), .22);
    for(const id of ['gale','iron','bolt','crown']){
      const us=id===was('gale'), mine=us ? st>=0 : st<0;
      const section=m.sections, leader=section && (section.team ? section.away : this.home);
      const v=section ? (was(leader)===id ? (.92+.1*k)*section.call.w : 0) :
        chant && mine && (us || id===was(this.away)) ? (us?.62:.46)+k*.12 : 0;
      this.vol('ch_'+id,this.empty ? 0 : v,section ? .074 : .25);
    }
  }
  // the next eighth note, so that stings land on the beat
  beatIn(div = .5) { this.sync(); const u = 60 / BPM * div, p = this.pos; return (Math.ceil(p / u) * u - p) / this.rate; }
  point(us) { if (!this.ok()) return; this.play('stand', us ? 'j_pt_us' : 'j_pt_them', us ? .80 : .62, { at: this.loops.m_base ? this.beatIn() : 0, fix: 1, must: 1, to: this.mus }); this.duck(.5, .5, .5); }
  fanfare(win) { if (!this.ok()) return; this.play('stand', win ? 'j_win' : 'j_lose', win ? 1 : .9, { fix: 1, must: 1, to: this.mus, at: .05 }); if (win) this.roar(1.4, { v: .8, at: .2 }); }
}
