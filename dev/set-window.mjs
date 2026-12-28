// node dev/set-window.mjs — the second ball can be a set or a setter dump.
// In rotation 3, seed 2 used to put the guide hand 99 mm inside the ball.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../js/vendor/three.module.min.js';
import { Character, loadModel } from '../js/figure.js';
import { lookOf } from '../js/looks.js';
import { loadMotion } from '../js/motion.js';
import { Animator } from '../js/anim.js';
import { Match } from '../js/sim.js';
import { observe } from '../js/rally-response.js';
import { BALL_R } from '../js/config.js';
import { displayBall } from '../js/contact.js';
import { touchBall } from '../js/ink7.js';

globalThis.fetch = async path => ({ json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url))) });
THREE.TextureLoader.prototype.load = (_, done) => done(new THREE.Texture());
await loadMotion();
const dt = 1/30;
const kit = { k:Array(8).fill('#fff'), s:Array(3).fill('#fff') };
function clearance(ball, pieces, start, end) {
  let nearest = Infinity;
  const point = new THREE.Vector3();
  for (let i=start;i<end;i++) {
    if (pieces.a[i].equals(pieces.b[i])) point.copy(pieces.a[i]);
    else new THREE.Line3(pieces.a[i],pieces.b[i]).closestPointToPoint(ball,true,point);
    nearest = Math.min(nearest,ball.distanceTo(point)-BALL_R-pieces.r[i]);
  }
  return nearest;
}

const seen = new Set();
for (const tip of [false,true]) {
  const m = new Match({human:0,seed:2,level:'normal',away:'bolt',target:3,turn:3});
  m.pauseLen = .1;
  m.tmo = [0,0];
  const player = m.players.find(p=>p.key==='setter');
  const look = lookOf(player.key);
  const c = new Character(await loadModel(look.style),look,kit,{height:player.d.h});
  const rig = new Animator(c,player);
  rig.seed=.3;
  rig.ph=0;
  rig.placeFeet();
  for (let step=0;step<1200 && !m.over;step++) {
    const t=m.t, beat=m.beat;
    if (m.state==='serveWait' && !m.serving) m.press('hit');
    if (beat && !beat.done && m.realLeft(beat)<=0)
      m.press(beat.kind==='set' ? (tip ? 'tip' : 'hit') : m.colour(beat)==='b' ? 'tip' : 'hit');
    m.update(dt);
    for (const e of m.ev) observe(e,m);
    const set=m.ev.find(e=>e.type==='set' && e.p===player);
    if (Math.abs(player.act.tc-m.t)<.76 || set) rig.update(m.t,m.t-t,dt,m,m.ball);
    if (set && player.act.how!=='bump') {
      const attack=m.ev.find(e=>e.type==='attack' && e.p===player);
      const label=(attack?'dump':'pass')+' '+player.act.how;
      const ball=new THREE.Vector3().copy(displayBall(touchBall(set.pos,c,attack||set,BALL_R),[c]));
      const shift=ball.distanceTo(set.pos);
      assert(c.matchPose && c.matchPose!==c.wp,label+' missing isolated pose');
      assert(shift<.020,label+' ball displacement '+shift);
      assert(ball.y>c.wp[5].y+.24,label+' low window');
      for (const k of [0,1]) {
        const h=c.handPieces(k), fingers=clearance(ball,h,0,15), palm=clearance(ball,h,15,20);
        if (attack && k===Number(!!player.d.lefty)) {
          assert(fingers>.020 && palm>.020,label+' obstructed by guide hand');
        } else {
          assert(fingers>0 && fingers<.002,label+' fingers '+fingers);
          assert(palm>.002,label+' palm '+palm);
        }
      }
      if (!attack) {
        const l=c.handPieces(0), r=c.handPieces(1);
        for (const i of [8,14]) {
          const span=l.b[i].distanceTo(r.b[i]);
          assert(span>.025 && span<.095,label+' finger window '+span);
        }
      }
      seen.add(label);
      console.log(label,m.t.toFixed(3),'s, ball correction mm',(shift*1000).toFixed(2));
      if (!tip || seen.has('dump setj')) break;
    }
    m.ev.length=0;
  }
  c.free();
}
assert([...seen].some(k=>k.startsWith('pass ')));
assert(seen.has('dump setj'));
