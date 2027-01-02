// Is she really there when she plays the ball? Whole matches without pictures; for every touch the distance on the floor between her and the ball.
// node dev/reach.mjs [matches=60] [SHOW=5 : where and when the worst ones happen]
import {Bot} from './bot/bot.mjs';
const sim = await import('../js/sim.js').catch(() => import('../game/js/sim.js')); const { Match } = sim;
const N = +(process.argv[2] || 60), LIM = { plat: 1.0, over: 1.0, sit: 1.0, dive: 1.45, set: 1.05, attack: .85, serve: .6 }, D = {}, bad = [];
const note = (k, lim, d, e, m, g, up) => { const o = D[k] = D[k] || { L: [], far: 0, up: -9 }; o.L.push(d); if (up !== undefined) o.up = Math.max(o.up, up); if (d > lim) { o.far++; bad.push([d - lim, `${k} ${d.toFixed(2)} m, match ${g}, ${m.t.toFixed(1)} s, ${e.p.key}`]); } };
for (let g = 0; g < N; g++) {
  const m = new Match({ human: 0, away: ['iron', 'bolt', 'crown'][g % 3], level: 'normal', seed: 900 + g, target: 11 }), at = new Map(); m.pauseLen = .05; m.tmo = [0, 0];
  // update() can advance several simulation ticks. Sample at emit,
  // before a slide, landing or change of goal moves the player again.
  const emit=m.emit;
  m.emit=function(type,o){
    if(o?.pos && o.p) at.set(o.pos,{ x:o.p.x,z:o.p.z });
    return emit.call(this,type,o);
  };
  const bot=new Bot(m,{seed:g+900,sig:.041,eye:.90,blk:.66});
  for (let k = 0; !m.over && k < 400000; k++) {
    if (m.state === 'timeout') m.resume(); bot.frame(1/60);
    at.clear(); m.update(1 / 60);
    for (const e of m.ev) {
      if (!e.pos || !e.p) continue; const q = at.get(e.pos), d = Math.hypot(q.x - e.pos.x, q.z - e.pos.z), who = e.p.team ? 'rival ' : 'us    ';
      if (e.type === 'recv') note(who + 'recv ' + e.style, LIM[e.style] ?? 1, d, e, m, g); else if (e.type === 'set' && e.k !== 'D') note(who + 'set', LIM.set, d, e, m, g);
      else if ((e.type === 'attack' && e.p.act.k === 'hit') || e.type === 'serve') note(who + e.type, LIM[e.type], d, e, m, g, e.pos.y - (e.p.reach + e.p.heightAt(m.t)));
    } m.ev.length = 0;
  }
  if(!m.over)throw Error('Match did not finish: '+g);
}
let far = 0, all = 0; for (const k of Object.keys(D).sort()) { const o = D[k], L = o.L.sort((a, b) => a - b); all += L.length; far += o.far; console.log(k.padEnd(18), String(L.length).padStart(5), 'middle', L[L.length >> 1].toFixed(2), ' 99%', L[Math.floor(L.length * .99)].toFixed(2), ' worst', L.at(-1).toFixed(2), ' too far', o.far, o.up > -9 ? ' ball above her hand at most ' + (o.up * 100).toFixed(0) + ' cm' : ''); }
for (const [, s] of bad.sort((a, b) => b[0] - a[0]).slice(0, +(process.env.SHOW || 0))) console.log('  ', s); console.log(all, 'touches,', far, 'from too far away'); process.exit(far > all * .002 ? 1 : 0);
