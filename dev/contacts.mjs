// Run the real player rig without a GPU. Only texture loading is stubbed.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { segseg, Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
import { Animator } from '../js/anim.js';
import { observe } from '../js/rally-response.js';
globalThis.fetch = async path => ({ json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url))) });
THREE.TextureLoader.prototype.load = (url, done) => done(new THREE.Texture());
await loadMotion();
const braids=process.env.BRAIDS ? await import('./braids.mjs') : null;
const wristsInPlay=process.env.WRISTS ? await import('./court-wrists.mjs') : null;
const audit=process.env.JOINTS ? await import('./joint-limits.mjs') : null;
import { BALL_R } from '../js/config.js';
import { displayBall } from '../js/contact.js';
import { Charge } from '../js/charge.js';
import { Match, RNG } from '../js/sim.js';
import { touchBall } from '../js/ink7.js';

// N=3 FPS=60 node dev/contacts.mjs. This samples the rig near contacts,
// independently of the browser's camera, slow motion and ball squash.
const kit = { k: Array(8).fill('#ffffff'), s: Array(3).fill('#ffffff') };
const dt = 1 / Number(process.env.FPS || 60);
// CHARGE=1 drives the held controls through the same contact checks.
// CHARGE=auto also holds through the jump and the contact window.
// MAX_GAP_MM=2 CHARGE=auto N=3 FPS=30 also checks for a missed surface
// (not just penetration), including the two-forearm save against Iron.
const limit = Number(process.env.MAX_GAP_MM ?? Infinity);
const continuous=process.env.CHARGE==='auto';
const holds=continuous || process.env.CHARGE==='1';
const stats = { recv: [], set: [], attack: [], block: [] };
const simulation = { recv: [], set: [], attack: [], block: [] };
if (holds) { stats.serve=[]; simulation.serve=[]; }
const p = new THREE.Vector3(), u = p.clone(), v = p.clone();
function gap(a, b, r) {
  u.subVectors(b, a);
  v.subVectors(p, a);
  const t = Math.min(1, Math.max(0, v.dot(u) / (u.lengthSq() || 1)));
  return v.addScaledVector(u, -t).length() - r - BALL_R;
}
function measure(c, e, visual) {
  p.copy(visual?displayBall(touchBall(e.pos,c,e,BALL_R),[c]):e.pos);
  const dist = [0, 1].map(k => {
    const h = c.handPieces(k);
    return Math.min(...h.a.map((x, i) => gap(x, h.b[i], h.r[i])));
  });
  if (e.type === 'recv' || e.p.act.how === 'bump') {
    for (const j of [8, 15]) dist.push(gap(c.wp[j], c.wp[j + 1], .034 * c.scale));
  }
  if(c.kick && e.type==='recv') dist.push(gap(c.wp[c.kick],c.wp[c.kick+1],.045*c.scale));
  const distance = Math.min(...dist) * 1000;
  if(e.type==='block'){
    // A correct final image alone could hide a ball pulled off its path.
    const shift=1000*p.distanceTo(e.pos);
    assert(Math.abs(distance)<=5 && shift<=5,
      `${e.p.key} block ${e.result} ${visual?'display':'path'} gap ${distance.toFixed(2)} mm shift ${shift.toFixed(2)} mm`);
  }
  if (visual) assert(distance <= limit,
    `${e.p.key} ${e.type} ${e.style || ''} gap ${distance.toFixed(3)} mm exceeds ${limit} mm`);
  const mm = Math.round(distance);
  assert(Number.isFinite(mm));
  (visual?stats:simulation)[e.type].push(mm);
  if (process.env.VERBOSE && visual && (mm < 0 || mm > 2)) console.log(e.type, e.p.key, e.style || e.p.act.how, mm);
}

let worst = Infinity, checked = 0;
let grips = 0, gripGap = Infinity, reversal = 0, maxSpan = 0, platforms = 0;
// N=16 CHARGE=auto FPS=30 exercises the crossover in match 8 and the
// low elbow clearance on the roll in match 15. Check the pose as well as
// the distance to the nearest surface, which can hide a split grip.
let linkedDives=0, diveSpan=0;
const wrists = new WeakMap();
let freeReversal=0;
function checkHands(a, time, inWindow) {
  const c = a.c;
  if (a.S.ik?.k==='dive' && a.S.ik.h==='LR' && a.S.ik.w>.99 && c.joined>.99) {
    const width=c.wp[7].distanceTo(c.wp[14])/c.scale;
    const span=c.wp[9].distanceTo(c.wp[16])/c.scale;
    assert(width>.20 && width<.38, 'displaced shoulders '+a.p.key+' at '+time+'s, width '+width);
    assert(span<.08,'split dive grip '+a.p.key+' at '+time+'s, span '+span);
    linkedDives++;
    diveSpan=Math.max(diveSpan,span);
  }
  if (c.joined > .999 && a.S.ik?.k === 'plat' && a.S.ik.w > .99) {
    const span = c.wp[9].distanceTo(c.wp[16]) / c.scale;
    assert(span < .060, 'loose platform ' + a.p.key + ' at ' + time + 's, span ' + span);
    maxSpan = Math.max(maxSpan, span);
    platforms++;
  }
  if (c.joined > .02) {
    const L = c.handPieces(0), R = c.handPieces(1);
    for (let i = 0; i < L.a.length; i++) for (let j = 0; j < R.a.length; j++) {
      const d = segseg(L.a[i], L.b[i], R.a[j], R.b[j], u, v);
      gripGap = Math.min(gripGap, d - L.r[i] - R.r[j]);
    }
    grips++;
  }
  for (const j of [9, 16]) {
    const hand = c.wp[j], relative = hand.clone().sub(c.wp[j-2]), prev = wrists.get(hand);
    const delta = new THREE.Vector3();
    if (prev && time - prev.time < .06) {
      delta.subVectors(relative, prev.relative);
      if (delta.dot(prev.delta) < -.6 * delta.length() * prev.delta.length()) {
        // Only consecutive samples in the touch window have the same continuity
        // contract as the default test. Free arm beats deliberately change direction.
        const touch=inWindow && prev.inWindow && prev.lastInWindow;
        const turn=Math.min(delta.length(), prev.delta.length());
        if(process.env.TRACE&&turn>(touch?reversal:freeReversal)) console.log(touch?'turn':'idleTurn',a.p.key,time,a.p.act.k,a.S.ik?.k,j,delta.length()*1000,prev.delta.length()*1000,c.joined);
        if(touch) reversal=Math.max(reversal,turn);
        else freeReversal=Math.max(freeReversal,turn);
      }
    }
    wrists.set(hand, { relative, delta, time, inWindow, lastInWindow:prev?.inWindow });
  }
}
const bodySegments = [[0, 2, .125], [2, 4, .125], [4, 5, .05], [7, 8, .042], [14, 15, .042],
  [20, 21, .075], [21, 22, .05], [22, 23, .045], [24, 25, .075], [25, 26, .05], [26, 27, .045]];
const knee=new THREE.Vector3(), moved=knee.clone();
const activeRigs=new Set();
let recovery=0,fold=0;
function checkLegs(c,player,n,seed) {
  activeRigs.add(player.key);
  for(const j of [20,24]){
    const P=c.wp;
    if(P[j+1].distanceToSquared(P[2])>(.77*c.scale)**2)continue;
    for(let k=0;k<=12;k++){
      const f=.28+.06*k;
      knee.lerpVectors(P[j],P[j+1],f);
      if(!c.outOf(knee,.085-.03*f,moved,true))continue;
      const d=moved.length()/c.scale;
      if(d>fold && process.env.TRACE)console.log('fold',seed,n,player.key,player.act.k,j,f,d*1000);
      if(d>.002)recovery++;
      fold=Math.max(fold,d);
    }
  }
}
let chestMax = 0, chestFrames = 0;
function checkChest(c) {
  const q = new THREE.Vector3(), push = new THREE.Vector3();
  for (const a of [7,14]) for (let i=3; i<=10; i++) {
    const j = i<=5 ? a : a+1, t = i<=5 ? i/5 : (i-5)/5;
    q.lerpVectors(c.wp[j], c.wp[j+1], t);
    if (c.outOf(q, c.armRadius(j,t), push, true)) {
      if(process.env.TRACE && push.length()>chestMax)console.log("chest",c.look.style,a,i,push.length()*1000);
      chestMax = Math.max(chestMax, push.length());
      if (push.length()>.003) chestFrames++;
    }
  }
}
function checkDisplay(c) {
  const head = c.wp[5].clone();
  head.y += c.scale * .10;
  worst = Math.min(worst, p.distanceTo(head) - BALL_R - c.scale * .115);
  for (const [a, b, r] of bodySegments) worst = Math.min(worst, gap(c.wp[a], c.wp[b], c.scale * r));
  for (const k of [0, 1]) {
    const j = k ? 15 : 8;
    const hand = c.handPieces(k);
    worst = Math.min(worst, gap(c.wp[j], c.wp[j + 1], c.scale * .034));
    for (let i = 0; i < hand.a.length; i++) worst = Math.min(worst, gap(hand.a[i], hand.b[i], hand.r[i]));
  }
  checked++;
}

for (let seed = Number(process.env.FIRST || 1); seed <= Number(process.env.N || 3); seed++) {
  // Reproduce breathing, idle habits and the random pose offset as well
  // as the trajectory. The match has independent simulation RNGs.
  const poses=new RNG(7300+seed+Number(process.env.VARIANT||0));
  Math.random=()=>poses.next();
  const teams = process.env.EIGHT ? ['iron','bolt','crown','tide','beat','pine','flare'] : ['iron','bolt','crown'];
  const away = process.env.AWAY || teams[(seed - 1) % teams.length];
  // A second rotation covers the home bench while keeping all opponents
  // on their own side and their normal match AI.
  const six=process.env.BENCH ? ['setter','tang','quick','xia','ace','han'] : undefined;
  const m = new Match({ human: 0, seed, level:'normal',away,six,target:Number(process.env.POINTS||3) });
  m.pauseLen = .1;
  const controller=new Charge((b,sub,power,aim,assisted)=>{
    if(aim) Object.assign(m.stick,aim);
    m.press(b,sub,power,assisted);
  },()=>{});
  const rig = new Map(), active = new Map();
  for (let n = 0; !m.over && n * dt < 500; n++) {
    if(m.state==='timeout')m.resume();
    const b = m.beat, t = m.t;
    if (m.state === 'serveWait' && m.serving === 0) m.press('hit');
    const auto=continuous && m.state==='set' && m.hit?.p.team===0 && !m.hit.swung &&
      (controller.waiting(m) || b && (b.kind==='jump' || b.kind==='hit') && m.colour(b)!=='b');
    if(auto) {
      if(!controller.check(m) && !controller.run) controller.down(m,1,'hit',0,m.stick);
    } else if (b && !b.done) {
      const key=m.colour(b)==='b'?'tip':'hit', left=m.realLeft(b);
      if(holds && !controller.check(m) && left>.23 &&
        (b.kind==='hit' && key==='hit' || b.kind==='recv' && !b.out && !b.cover && m.dig?.spd>=16))
        controller.down(m,1,key,0,m.stick);
      if(left<=0) {
        if(controller.hold) controller.up(m,1,0);
        else m.press(key);
      }
    }
    if(holds) controller.tick(m,dt);
    m.update(dt);
    for(const e of m.ev) observe(e,m);
    const events = m.ev.filter(e => Object.hasOwn(stats, e.type));
    for (const e of events) active.set(e.p, m.t + .25);
    const players = [];
    for (const q of m.players) {
      const inWindow = Math.abs(m.t - q.act.tc) < .76 || m.t < active.get(q) ||
        q.act.k==='blk' && (q.air || Math.abs(q.act.tj-m.t)<.12);
      if (!process.env.ALL && !inWindow) continue;
      if (!rig.has(q)) {
        const look = lookOf(q.key);
        const c = new Character(await loadModel(look.style), look, kit, { height: q.d.h });
        const a = new Animator(c, q);
        a.seed = .3;
        a.ph = 0;
        a.placeFeet();
        rig.set(q, a);
      }
      const a = rig.get(q);
      if (holds) for(const e of m.ev) if(e.p===q && (e.type==='recv'||e.type==='shank')) a.absorb(e,m.t);
      a.update(m.t, m.t - t, dt, m, m.ball);
      audit?.verifyJoints(a,m);
      wristsInPlay?.inspectWrists(a,m,seed,n);
      braids?.checkBraids(a.c,[q.key,q.act.k,seed,n].join('/'));
      checkHands(a, m.t, inWindow);
      checkChest(a.c);
      if(process.env.LEGS)checkLegs(a.c,q,n,seed);
      players.push(a.c);
      for (const e of events) if (e.p === q) {
        if (e.type === 'recv' && e.style === 'plat') {
          assert.equal(a.S.ik?.k, 'plat', q.key + ' lost platform at ' + m.t);
          assert(a.c.joined > .95, q.key + ' opened grip at ' + m.t);
        }
        measure(a.c,e,false);
        measure(a.c,e,true);
      }
    }
    if (!m.ball.held) {
      const e=events.at(-1);
      const shown=e?touchBall(m.ball,rig.get(e.p)?.c,e,BALL_R):m.ball;
      p.copy(displayBall(shown, players));
      for (const c of players) checkDisplay(c);
    }
    m.ev.length = 0;
  }
  assert(m.over);
}
wristsInPlay?.wristReport();
for (const [kind, gaps] of Object.entries(stats)) {
  gaps.sort((a, b) => a - b);
  if(kind==='block' && !gaps.length && !process.env.BLOCKS)continue;
  assert(gaps.length > 0,kind);
  const raw=simulation[kind].sort((a,b)=>a-b);
  console.log(kind,raw.length,'simulation min/median/max mm',raw[0],raw[raw.length>>1],raw.at(-1));
  console.log(kind, gaps.length, 'display min/median/max mm', gaps[0], gaps[gaps.length >> 1], gaps.at(-1));
}
if(process.env.LEGS){
  console.log('Players observed',activeRigs.size,[...activeRigs].join(','));
  console.log('Folded knee contact mm',fold*1000,'over 2mm',recovery);
  assert.equal(recovery,0);
}
audit?.summary();
braids?.checkBraidStats();
console.log('Visual samples', checked, 'minimum gap mm', worst * 1000);
assert(checked && worst >= 0);
console.log('Joined frames', grips, 'minimum gap mm', gripGap * 1000, 'league wrist reversal mm', reversal * 1000);
assert(grips && gripGap >= 0);
console.log('Two-arm dive frames',linkedDives,'maximum relative wrist span (mm)',diveSpan*1000);
console.log('Full platforms', platforms, 'maximum wrist span (mm)', maxSpan * 1000);
assert(platforms > 0);

console.log('Chest overlap mm', chestMax*1000, 'samples >3mm', chestFrames);
if(process.env.ALL)console.log('Off-ball wrist reversal mm',freeReversal*1000);
assert(freeReversal <= .05);
assert(reversal < .0001);
assert.equal(chestFrames, 0);
assert.equal(chestMax, 0);
