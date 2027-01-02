// Manga direction on top of the camera work: portrait cut-ins for hitters and blockers, and the scenes after a point.
import * as THREE from './vendor/three.module.min.js';
import { TEAMS, SP_COL, HALF_W, HALF_L, BALL_R, byTeam, kin } from './config.js';
import { reaction } from './court-voice.js';
import { PANEL } from './camera.js';
import { CAM, PAGES, SHOTS, TEAM, Deck } from './joy.js';
import { listen, responseCount, pointKind, answer } from './acknowledge.js';
import { photoBeat, celebrationFit } from './encore.js';
import { cardOf, MINE, PAIRS } from './own.js';
import { drawLoss, watchLoss } from './mistakes.js';
import { SCENES, mirror } from './team.js';

export const PAGE = byTeam({ gale: '#ff6a4d', iron: '#f5b01c', bolt: '#8d63f2', tide:'#18ac9d', beat:'#ff894c', pine:'#51a367', flare:'#5180f7', crown: '#d63a57' });
const $_ = id => document.getElementById(id), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// cards with a raised hand worth a close look, cards that hide the eyes, cameras that can follow somebody who runs, team scenes for the last point of a match
const FISTS = new Set(['sky', 'pull', 'hero', 'lasso', 'bigwave', 'verdict']), MASKED = new Set(['peekaboo', 'scope', 'thanks', 'sweat', 'archer']), ROAM = new Set(['lifted', 'tripod', 'low', 'spiral', 'wideeye', 'floorin', 'handheld', 'pendulum']), GRAND = new Set(['jumpall', 'mosh', 'stackLow', 'present', 'carousel', 'dance']);
// Hands that say something want to be seen from the front: cameras that show them badly come last, and where she is first seen from behind she waits until the lens has come round.
const HANDS = { eyes: .02, snap3: .05, above: .03, profile: .03, selfie: .4, plunge: .6, crane: .6, ring: .5, heli: .5, reveal: .6, shoulder: .6, number: .6, half: .7, spiral: .6 }, LATE = { reveal: .80, shoulder: .55, number: 1.15, ring: .55, netside: .30, heli: .35, swoop: .30 };
// what the court camera does behind a page
const UNDER = { splash: { a: [-20, -12], r: [3.0, 2.6], y: [1.3, 1.4], f: [1.6, 1.35], b: .52, k: 3 }, strips: { a: [30, 22], r: [3.0, 2.6], y: [1.3, 1.4], f: [1.6, 1.35], b: .52, k: 3 }, twins: { a: [-30, -20], r: [3.1, 2.7], y: [1.3, 1.4], f: [1.6, 1.4], b: .52, k: 3 }, photo: { a: [16, -14], r: [6.4, 5.6], y: [2.4, 2.1], f: [4.8, 4.3], b: 2.5, k: 3 }, diagonal: { a: [-24, 10], r: [7.2, 6.4], y: [2.7, 2.4], f: [5.4, 4.9], b: 2.8, k: 3 }, number: { a: [14, 20], r: [3.0, 2.6], y: [1.3, 1.4], f: [1.6, 1.35], b: .52, k: 3 } };
const HOT = byTeam({ gale: '#ff3b1f', iron: '#f09a00', bolt: '#7a45ea', tide:'#007b76', beat:'#e14c24', pine:'#226136', flare:'#234cd4', crown: '#c81f42' }), KIND = { L: '強攻', R: '強攻', Q: '快攻', P: '後排攻擊', D: '二次球', SV: '發球' };

// The first big point gets a personal gesture instead of a shared pose.
// These use the same deck as ordinary celebrations, so they cannot repeat.
export const SIGNATURE = {
  ace:'cannon', setter:'sunrise', quick:'bird', lefty:'southpaw', elegant:'moon',
  tower:'bricks', libero:'swallow', xia:'surf', han:'door', tang:'whichhand',
  i_goggle:'frame', i_cannon:'reins', i_wall:'shield', i_violet:'umbrella',
  i_wave:'harvest', i_giant:'pearl', i_libero:'fish',
  b_shadow:'fox', b_wave:'kite', b_spark:'bolt', b_violet:'quickdraw',
  b_cannon:'fingerheart', b_wall:'mountain', b_libero:'antlers',
  c_shadow:'brush', c_queen:'salute', c_giant:'cloud', c_goggle:'book',
  c_violet:'fistpalm', c_spark:'twoguns', c_libero:'pinkyswear',
  t_chart:  'compass',
  t_wake:   'paddle',
  t_reef:   'together',
  t_sail:   'tack',
  t_rill:   'hem',
  t_bank:   'skip',
  t_pearl:  'gleam',
  r_tempo:  'syncopate',
  r_brass:  'volume',
  r_sync:   'heel',
  r_echo:   'listen',
  r_swing:  'swing',
  r_bass:   'tick',
  r_click:  'offbeat',
  p_stem:   'contour',
  p_ridge:  'summit',
  p_ash:    'soar',
  p_peak:   'anchor',
  p_leaf:   'petals',
  p_grove:  'press',
  p_moss:   'listenlow',
  f_lens:   'frameup',
  f_dawn:   'focusline',
  f_arc:    'cadence',
  f_glint:  'beacon',
  f_prism:  'refract',
  f_halo:   'orbit',
  f_lux:    'catchlight',
};

export class Film {
  constructor(g, snd, memo = {}) { this.g = g; this.snd = snd; this.said = {}; this.memo = memo; this.deal(); }
  get tall() { return this.g.fx.W < this.g.fx.H; }
  id(p) { return p.team ? this.g.away : 'gale'; }
  col(p) { return p.team ? PAGE[this.g.away] : SP_COL[p.key] || PAGE.gale; }
  // never the same thing twice in a row, and rarely the same thing as two points ago
  pick(L, key = 'scene') { const S = this.said[key] = this.said[key] || [], w = L.map(k => S[0] === k ? 0 : S[1] === k ? .35 : S[2] === k ? .8 : 1), sum = w.reduce((a, b) => a + b, 0) || 1; let r = Math.random() * sum, q = L[0]; for (let i = 0; i < L.length; i++) if ((r -= w[i]) <= 0 && w[i] > 0) { q = L[i]; break; } S.unshift(q); S.length = Math.min(S.length, 3); return q; }

  // ---------- head portraits: the hitter on our side of the page, the blocker on hers ----------
  slot(p, right) { const T = this.tall; return T ? (right ? [[.540, .800], [.985, .786], [.985, .628], [.492, .628]] : [[.015, .786], [.508, .800], [.460, .628], [.015, .628]]) : (right ? [[.798, .800], [.988, .800], [.988, .455], [.772, .455]] : [[.012, .800], [.202, .800], [.228, .455], [.012, .455]]); }
  face(p, right, o = {}) {
    if(this.g.onCourt)return;
    if (this.g.dr) return;
    const g = this.g, fx = g.fx, c = g.ch.get(p), T = this.tall, i = right ? 1 : 0, hot = HOT[this.id(p)], x = T ? (right ? .855 : .145) : (right ? .895 : .105), y = T ? .652 : .505, up = fx.panelUp(i); if (up && up.tag === p.key) return; if (up) fx.dropPanel(i, 0);
    const W = [[p.d.name, x, y, { h: T ? .140 : .125, c: hot, rot: right ? .05 : -.06 }]];
    fx.panel(i, this.slot(p, right), o.life || 2.4, PANEL.bust(c, right ? 1 : -1, this.col(p), o.cam), { from: right ? 'right' : 'left', drift: [right ? -.012 : .012, 0], words: W, tag: p.key, delay: o.delay || 0 }); this.g.quiet(); if (!o.mute) this.snd.whoosh(.32);
  }
  // One face at a time, for as long as the moment lasts. It slides in at the top of a tall page, or on the side of a wide one where the ring is not,
  // and it is alive: the same girl at the same moment, seen from the front. The camera on the court never has to cut for it.
  close(p, o = {}) {
    if(this.g.onCourt){
      if(o.mood)this.g.an.get(p)?.mi.set(o.mood,.65,8);
      return;
    }
    if (this.g.dr) return;
    const g = this.g, fx = g.fx, c = g.ch.get(p), T = this.tall, up = fx.panelUp(2); this.shutT = 0; if (up && up.tag === p.key && !!up.gold === !!o.gold) { up.l = Math.max(up.l, 8); if (o.mood) g.an.get(p).mi.set(o.mood, 1.0, 8); return; }
    if (up) fx.dropPanel(2, 0); const us = !p.team, right = T ? p.x > 0 : p.x <= .3, col = o.gold ? '#ffb21f' : this.col(p), hot = HOT[this.id(p)], f = q => right ? q : q.map(a => [1 - a[0], a[1]]).reverse(), h = o.gold ? .035 : 0;
    fx.panel(2, f(T ? o.gold ? [[-.02, .895], [1.02, .925], [1.02, .735 - h], [-.02, .705 - h]] : [[-.02, .914], [1.02, .936], [1.02, .826], [-.02, .804]] : [[.715, .845], [.99, .865], [.99, .455], [.690, .425]]), 9, PANEL.cut(c, right ? 1 : -1, col, { z: () => g.pz || 0, gold: o.gold, strip: T && !o.gold }), { from: right ? 'right' : 'left', quick: o.quick || .17, delay: o.delay || 0, tag: p.key, words: o.gold ? null : [[p.d.name, T ? (right ? .17 : .83) : (right ? .765 : .235), T ? .822 : .485, { h: T ? .140 : .125, c: hot, rot: right ? .05 : -.05 }]] });
    fx.panels[2].gold = !!o.gold; g.pz = 0; g.quiet(); $_('beats').classList.add('low'); if (!o.mute) this.snd.whoosh(.30); const mi = g.an.get(p).mi; mi.set(o.mood || (o.gold ? 'glare' : 'grit'), 1.6, 8); mi.bl = -1; mi.next = Math.max(mi.next || 0, 1.2);
  }
  shutIn(sec) { this.shutT = sec; }
  shut(sec = .12) { this.shutT = 0; this.g.fx.dropPanel(2, sec); $_('beats').classList.remove('low'); }
  // After a dead ball only. A comic already on screen has priority.
  reaction(){
    if(this.g.onCourt)return;
    const {m,fx,ref,arena,demo,dr,repB}=this.g;
    if(demo || dr)return;
    if(repB || m.state!=='point' || m.skip){
      if(fx.panels[1]?.tag==='arena')fx.dropPanel(1,0);
      return;
    }
    if(this.shutT>0)return;
    const sig=ref?.sig;
    if(sig?.kind!=='whistle' || sig===this.reacted)return;
    if(fx.panelUp(0) || fx.panelUp(1) || fx.panelUp(2))return;
    this.reacted=sig;
    const pts=m.score[0]+m.score[1];
    const bank=arena.stands.support?.power>=.8;
    if(pts>2 && !m.over && pts%3!==1 && !(bank && pts%3===0))return;
    // Reuse the existing dead-ball insert. Only a close line or a touch
    // needs the flag, and never at the expense of the next live ball.
    const call=this.g.staff?.lineCall;
    const edge=call && Math.max(Math.abs(call.x)-HALF_W,Math.abs(call.z)-HALF_L);
    const line=call && !this.lastFlag && (call.sig==='flagTouch' || Math.abs(edge-BALL_R)<.24) ? call : null;
    const fans=!line && (bank || !!this.lastOfficial);
    this.lastOfficial=!fans;
    this.lastFlag=!!line;
    const shape=this.tall?[[-.014,.812],[1.014,.852],[1.014,.446],[-.014,.405]]:
      [[.571,.802],[.982,.848],[.982,.25],[.495,.18]];
    fx.panel(1,shape,.97,this.sidelight(fans,arena.stands.rw,line),{from:'right',quick:.115,line:false,tag:'arena'});
  }
  sidelight(fans,winner,line=null){
    const {ref,scene,arena,staff}=this.g, c=line?.judge.c??ref.c, side=winner?-1:1;
    const flag=line?.judge.item.m;
    const bank=fans && arena.stands.support?.power>=.8 ? arena.stands.support.origin : 0;
    let previous=0;
    const shot=(cam,u,elapsed=u*.97)=>{
      shot.cam=cam;
      const wide=clamp(cam.aspect-1,0,1);
      if(line){
        const {x,z,yaw}=line.judge, out=line.sig==='flagOut', inside=line.sig==='flagIn';
        const f=Math.sin(yaw),r=Math.cos(yaw), k=u*u*(3-2*u);
        const h=out?1.65:inside?1.17:1.29;
        cam.position.set(x+f*2.57+r*.24,1.44,z+r*2.57-f*.24);
        cam.lookAt(x-r*.16,h*c.scale,z+f*.16);
        cam.fov=2*Math.atan(((inside?1.78:out?1.98:1.42)-.11*k)*c.scale/5.14)*180/Math.PI;
      }else if(bank){
        // A dead-ball insert on the actual winning bank. Open from the
        // first row to the rows behind it as they get up.
        const pull=u*(2-u);
        cam.position.set(bank*(8.84-1.52*pull),1.84+.45*pull,side*(7.42-.53*pull));
        cam.lookAt(bank*12.25,2.12+.64*pull,side*8.43);
        cam.fov=39-7*wide+4*pull;
      }else if(fans){
        const z=side*8.1;
        cam.position.set(9.16+.24*u,1.83+.14*u,z-side*(.38-.56*u));
        cam.lookAt(11.15,2.02+.087*Math.sin(u*3),z);
        cam.fov=51-13*wide-4*u;
        if(staff?.front){
          staff.cheerRow(winner,elapsed,Math.max(.001,elapsed-previous));
          previous=elapsed;
        }
      }else{
        const h=c.wp[5], k=clamp((u-.21)*1.67,0,1), reach=k*k*(3-2*k);
        cam.position.set(h.x-.69-.59*reach,h.y-.054-.039*reach,side*(.39-.24*u));
        cam.lookAt(h.x-.031*(1-reach),h.y+.029-.145*reach,side*(-.026+.273*reach));
        cam.fov=37+(10-7*wide)*reach;
      }
      cam.userData.inStands=fans;
      cam.userData.fanTrio=fans && !bank && staff?.front ? side*8.1 : 0;
      cam.userData.whistle=!fans && !line;
      cam.userData.aperture=bank?.32:fans?1.33:1.95;
      cam.userData.focusDistance=line?2.52:bank?3.9:fans?1.8:.7;
    };
    shot.paint=r=>{
      const hidden=[], was=c.group.visible, px=c.px, seen=c.seen;
      const outlined=c.line.visible,marked=flag?.visible;
      try{
        for(const o of scene.children)if(o.visible && o!==arena.g && o!==c.group){
          o.visible=false;
          hidden.push(o);
        }
        c.group.visible=!fans;
        if(flag)flag.visible=c.line.visible=true;
        if(staff?.fans)staff.fans.visible=fans && !bank;
        if(!fans)c.view(960,true);
        arena.render(r,scene,shot.cam);
      }finally{
        if(staff?.fans)staff.fans.visible=false;
        for(const o of hidden)o.visible=true;
        if(flag){flag.visible=marked;c.line.visible=outlined;}
        c.group.visible=was;
        if(!fans)c.view(px,seen);
      }
    };
    return shot;
  }
  tick(dt) { this.reaction(); if (this.run) this.run.fn(); if (this.shutT > 0 && (this.shutT -= dt) <= 0) this.shut(); if (this.g.pz) this.g.pz *= 1; }
  // hitter goes up
  jump(p, opt, full) { const us = !p.team; this.face(p, !us, { t: KIND[opt] || '', delay: full ? .50 : 0, life: 2.6, cam: { a: .42, up: -.05, fov: 21 } }); }
  // the first blocker who goes up near the ball answers from the other side
  leap(p) { const m = this.g.m, h = m.hit, x = h?.pc?.x ?? m.blk?.o?.pc?.x; if (x !== undefined && Math.abs(p.x - x) > 1.5) return; const us = !p.team; const q = this.g.fx.panels[2]; this.face(p, !us, { t: '攔網', life: 1.6, delay: this.tall && q && q.l > 0 ? q.l - .06 : 0, cam: { a: .36, up: -.10, fov: 22 } }); }
  // a spectacular save
  save(p, dive) {
    if(this.g.onCourt)return;
    if (dive) { const T = this.tall; this.g.quiet(); this.g.fx.word('救球', { sx: T ? .5 : .70, sy: T ? .70 : .74 }, { h: T ? .20 : .18, c: HOT[this.id(p)], rot: -.06, life: .62, dx: 0, dy: 0 }); this.g.fx.word(p.d.name, { sx: T ? .24 : .52, sy: T ? .775 : .86 }, { h: .12, c: '#fffaf0', rot: -.06, life: .60, dx: 0, dy: 0, late: .05 }); return; } // the camera itself is on her
    this.face(p, !!p.team, { t: dive ? '撈起來！' : '接住！', life: .72, cam: { a: .30, up: .0, fov: 21 }, mute: 1 }); }
  // the wall says no: one broad strip across the page
  stuff(p, victim) {
    if(this.g.onCourt)return;
    if (p.team) { this.g.fx.dropPanel(1, 0); this.face(p, true, { t: '封殺！！', life: .95, cam: { a: .3, up: -.1, fov: 22 } }); return; } // the ball is falling on our side: keep the court in view
    const g = this.g, fx = g.fx, T = this.tall, us = !p.team, hot = HOT[this.id(p)]; fx.dropPanel(0, 0); fx.dropPanel(1, 0); const f = q => us ? q : q.map(a => [1 - a[0], a[1]]).reverse();
    fx.panel(0, f(T ? [[-.02, .815], [1.02, .860], [1.02, .640], [-.02, .575]] : [[-.01, .93], [.60, .96], [.50, .40], [-.01, .36]]), 1.6, PANEL.bust(g.ch.get(p), us ? -1 : 1, this.col(p), { a: .30, fov: T ? 19 : 23, up: -.10, y: .0 }), { from: us ? 'left' : 'right', drift: [us ? .03 : -.03, 0], quick: .13, words: [['攔網得分', T ? .5 : us ? .30 : .70, T ? .600 : .44, { h: T ? .24 : .24, c: hot, rot: us ? .05 : -.05 }], [p.d.name, T ? (us ? .17 : .83) : (us ? .085 : .915), T ? .780 : .60, { h: T ? .15 : .13, c: '#fffaf0' }]] });
    if (victim) fx.panel(1, f(T ? [[.56, .565], [1.02, .590], [1.02, .425], [.60, .425]] : [[.74, .60], [.99, .62], [.99, .28], [.76, .28]]), 1.3, PANEL.bust(g.ch.get(victim), us ? 1 : -1, '#7fb4d8', { a: .35, fov: 19 }), { from: us ? 'right' : 'left', delay: .26 });
  }

  // ---------- after the point ----------
  line(p, at, e) {
    const {score,opt}=this.g.m;
    const tight=score[p.team]<=score[1-p.team] || Math.max(...score)>=opt.target-1;
    const group=reaction(e,tight);
    const loss=e.loss;
    const after=loss?.p?.err_ && loss.reason!=='gap' ? Math.max(at,1.84) : at;
    this.when(after,()=>this.snd.speak?.(group,p,{must:1}));
  }
  loser(p) { const L = this.g.m.players.filter(q => q.on && q.team !== p.team); return L.find(q => q.err_) || L.find(q=>q===this.g.m.loss?.p) || L[0]; }
  when(sec, fn) { const g = this.g, m = g.m, r = m.rally; g.later(sec, () => { if (m.state === 'point' && m.rally === r && !m.skip && !g.gone) fn(); }); }
  // ---- the decks: every celebration, every camera move, every page and every team scene comes up once in a match, whoever scores ----
  deal() { this.solo = {}; this.photos = new Set(); this.mates = {}; this.shots = new Deck(this.g.onCourt ? SHOTS.filter(k=>!PAGES[k]) : SHOTS); this.teams = new Deck(TEAM); this.log = []; this.old = new Set(this.memo.joy || []); this.memo.joy = []; }
  // what the last match has shown comes later in this one
  fresh(k) { return this.old.has(k) ? .22 : 1; } note(k) { this.memo.joy.push(k); return k; }
  // The results screen can loop indefinitely. Continue from the player's
  // last point without consuming her saved gestures for the next match.
  results() {
    const encores = {};
    for (const [key, ids] of Object.entries(this.memo.encores || {})) encores[key] = ids.slice();
    return new Film(this.g, this.snd, { encores, joy: this.memo.joy });
  }
  // Keep the featured player's rotation across matches. Only a confirmed
  // point consumes a performance. No timers, input or match RNG are involved.
  card(p, big, feature=false, reason) {
    const key=p.key, personal=(p.d?.motion||key)+':'+SIGNATURE[key];
    const history=this.memo.encores ??= {};
    const used=history[key] ??= [];
    let deck=this.solo[key];
    if(!deck?.left.length){
      const all=MINE[key].filter(id=>id.includes(':') && (!feature || !id.includes(':ack')));
      const remaining=all.filter(id=>!used.includes(id));
      if(!remaining.length) used.splice(0,used.length-1);
      deck=this.solo[key]=new Deck(remaining.length?remaining:all.filter(id=>!used.includes(id)));
    }
    // In a match, leave the photo lane after a single portrait.
    // The album can still show the four opening portraits together.
    const portraits=feature ? (!reason || reason==='rally' || reason==='run') && used.length%11===0 : deck.played.length<4;
    const shots=portraits ? deck.left.filter(id=>id.includes(':photo')||photoBeat(id)) : [];
    const fresh=shots.filter(id=>!this.photos.has(cardOf(id).portrait));
    const action=feature && !portraits ? deck.left.filter(id=>!id.includes(':photo')&&!photoBeat(id)) : [];
    const pool=fresh.length?fresh:shots.length?shots:action.length?action:deck.left;
    const seven=feature && key==='quick' && (!reason || big) && deck.left.includes('quick:encore13');
    const signature=big && deck.left.includes(personal);
    const id=deck.draw(c=>{
      if(seven) return +(c==='quick:encore13');
      if(signature) return +(c===personal);
      if(!pool.includes(c)) return 0;
      // Do not open two consecutive sequences with the same pickup
      // or hold the same closing pose when another choice is available.
      if(c.includes(':encore')){
        const n=Number(c.split(':encore')[1]);
        const same=used.slice(-3).some(v=>{
          const old=Number(v.split(':encore')[1]);
          return Math.floor(n/10)===Math.floor(old/10)||n%10===old%10;
        });
        return same ? .001 : celebrationFit(c,reason);
      }
      return this.fresh(c)*(big && cardOf(c).fr==='f'?2.5:1);
    });
    used.push(id);
    const portrait=cardOf(id).portrait;
    if(portrait)this.photos.add(portrait);
    return this.note(id);
  }
  // how we look at it: whatever suits the movement; the biggest points get a whole page
  view(card, big) {
    if (cardOf(card).portrait) return this.note('@portrait' + (this.log.length % 4)).slice(1);
    const J = cardOf(card), sg = J.sign, wd = this.tall && J.wide > 1.25; return this.note('@' + this.shots.draw(s => { const pg = PAGES[s], K = CAM[s], f = pg || K.fr; let w = f === 'a' || J.fr === 'a' ? 1 : f === J.fr ? 1.5 : .03; if (sg) w *= HANDS[s] ?? 1; if (wd) w *= f === 'f' ? 2.5 : f === 'u' ? .15 : .7; if (s === 'fist') w = FISTS.has(card) || J.up ? 3 : .01; if (s === 'lifted') w = J.h ? 2.2 : .03; if ((s === 'eyes' || s === 'splash' || s === 'strips') && (MASKED.has(card) || J.mask)) w = .01; else if (s === 'eyes') w *= J.f || J.go || J.h?.[0]?.[0] < 1.2 ? .1 : 2; if (s === 'number' && !J.h && J.fr !== 'a') w *= .5; if (J.run) w = pg ? .005 : ROAM.has(s) ? 2 : .02; else if (J.go && (pg || s === 'longlens' || s === 'above')) w *= .1; if (big) w *= pg ? 14 : .12; else if (pg) w *= .8; return w * this.fresh('@' + s); })).slice(1);
  }
  // a team-mate in the background: half of one of her gestures and half of another, never the same two again in this match
  half(p) { const D = this.mates[p.key] = this.mates[p.key] || new Deck(PAIRS[p.key]), cut = q => q.split(':')[1].split('~'), c = D.draw(q => { const n = cut(q).filter(k => D.last?.includes(k)).length; return n ? n > 1 ? .002 : .04 : 1; }); D.last = [...cut(c), ...(D.last || [])].slice(0, 6); return c; }
  // Keep smile and recovery sequences independent across rallies.
  mourn(team) {
    const m=this.g.m, now=new Set(), book=this.memo.smiles ??= {};
    const loss=m.loss, lead=loss?.p;
    // Serve replays, scoring panels and solo cameras can all inspect
    // this point. Only the first pass through it consumes the gestures.
    if(loss && this.mourned===loss)return;
    this.mourned=loss;
    const players=lead ? [lead,...m.players.filter(q=>q!==lead)] : m.players;
    for (const q of players) {
      if (!q.on) continue;
      if (q.team!==team) {
        this.g.an.get(q).smileBook=book;
        continue;
      }
      const reason=q===lead ? loss.reason : q.err_ ? 'late' : 'support';
      const J=drawLoss(q,reason,this.memo,now);
      // Nearby teammates check the player directly. Others
      // take in the landing or stay at rest until their own turn.
      const together=q!==lead && lead && Math.hypot(lead.x-q.x,lead.z-q.z)<4.5;
      watchLoss(J,q,together?lead:m.ball);
      const lag=q===lead ? .14 : together ? .32 : .39+(q.d.no%5)*.078;
      this.play(q,'sad:'+q.key+':'+J.mistake.id,J,lag,{T:99,at:null});
      this.g.an.get(q).card.armed=true;
    }
  }
  play(p, nm, J, delay, o = {}) { const g = this.g, an = g.an.get(p); an.card = { nm, J, t0: g.m.t + delay, T: o.T || J.T, at: o.at === undefined ? 'cam' : o.at, x: o.x }; }
  // everybody forgets what she was doing: the next rally begins
  clear() { this.run = null; for (const a of this.g.an.values()) { a.card = null; a.c.signs = false; } }
  // Remember the last combination for the celebration only. Another
  // reception (including a block cover) starts a different combination.
  trackTouch(e) {
    const rally=this.g.m.rally;
    if(e.type==='newRally') this.link=null;
    if(e.type==='recv') this.link={rally,passer:e.p,save:!!(e.dive || e.sw)};
    if(e.type==='set') {
      if(this.link?.rally!==rally || this.link?.passer?.team!==e.p.team) this.link={rally};
      this.link.setter=e.p;
      this.link.to=e.to;
    }
  }
  partner(p,e) {
    const m=this.g.m, a=this.link;
    if(a && a.rally===m.rally && a.to===p && e.by===p && (e.why==='kill' || e.why==='tool')) {
      const mate=[a.save && a.passer,a.setter,a.passer].find(q=>q?.on && q!==p && q.team===p.team);
      if(mate) return mate;
    }
    return m.pairs?.[0]?.[1];
  }
  // Keep Match.point's destinations, turn to each other and stagger the replies.
  // The rest of the team has time to settle instead of posing for a photo.
  acknowledge(p, at, e, credit) {
    const g=this.g, m=g.m, allies=m.players.filter(q=>q.on && q.team===p.team && q!==p);
    const mate=this.partner(p,e) ?? allies[0];
    const kind=pointKind(m,e,this.link);
    const history=credit ? (this.memo.responses ??= {}) : (this.memo.resets ??= {});
    const partners=credit ? (this.memo.replies ??= {}) : (this.memo.regroup ??= {});
    const next=(q, avoid)=>{
      const book=avoid===undefined ? history : partners;
      const cards=Array.from({length:responseCount},(_,slot)=>{
        const id=q.key+':ack'+slot;
        return {id,slot,ack:cardOf(id).ack};
      });
      return answer(q.key,book,avoid===undefined || !credit ? kind : 'answer',avoid,cards);
    };
    const id=next(p), J=cardOf(id);
    const wait=Math.max(.59,at), T=wait+2.30;
    if(credit) {
      g.book?.saw(p.key,id);
      this.line(p,wait+J.k[1][0],e);
    }
    this.log.push({n:m.score[0]+m.score[1],p:credit?p.key:null,lead:p.key,
      card:id,reply:mate?.key,shot:'grp',kind});
    this.play(p,id,J,wait,{at:g.ch.get(mate)??null,T});
    let beat=m.score[0]+m.score[1];
    for(const q of allies) {
      const reply=q===mate ? next(q,J.ack) : null;
      this.play(q,reply??'listen',reply?cardOf(reply):listen(q.key,beat++),reply?wait+.37:.20,{at:g.ch.get(p),T});
    }
    // Show the player who made the error, once it is clear the ball
    // has landed. Re-use part of the pause instead of delaying service.
    // Keep the winning pair's shot for a clean winner and after replays.
    const fault=e.loss, q=fault?.p;
    const feature=q && q.err_ && at>=.5 && !g.dr && !g.demo &&
      !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const groupAt=feature ? wait+1.17 : wait;
    if(feature)this.winnerAt=groupAt;
    if(feature)this.when(wait,()=>{
      const yaw=q.yaw+(q.d.lefty?-.26:.26);
      const face=g.dir.clear?.(q,yaw,2.75,q)??yaw;
      const rising=q.down>m.t-.16;
      const fit=this.tall ? Math.max(2.12,1.10*g.fx.H/g.fx.W) : 2.12;
      const K={a:[0,q.d.lefty?-9:9],r:[2.75,2.60],y:[1.55,1.44],
        l:[rising?.82:1.18,1.20],f:[fit+(rising?.32:.12),fit],k:5,cut:true};
      g.dir.shot('grp',{p:q,c:q,K,T:groupAt-wait,face});
    });
    this.when(groupAt,()=>{
      if(mate) Object.assign(p.goal,{face:'mate',mate});
      const spot=m.spot?.get(mate)??mate??p, a=m.heroAt??p;
      const side=(spot.x-a.x)*(p.team?-1:1)>0?1:-1;
      // A slight diagonal keeps the passer and scorer in the same frame.
      const c=new THREE.Vector3((a.x+spot.x)*.5,0,(a.z+spot.z)*.5);
      const fit=this.tall ? Math.max(2.15,1.65*g.fx.H/g.fx.W) : 2.15;
      const K={a:[26,32],r:[3.6,3.35],y:[1.55,1.48],l:[1.28,1.25],
        f:[fit+.24,fit],k:3.8,cut:!!feature};
      g.dir.shot('grp',{p,c,K,T:T-groupAt,m:-side,face:p.team?Math.PI:0});
    });
    if(credit && !p.team) this.when(groupAt+.85,()=>g.shoot?.('point',p.d.name+'得分'));
    return T-at;
  }
  // Both live play and the end of a replay arrive here. Match.point gathers
  // around the setter on an error. Nobody earned a personal highlight then.
  celebrate(e, at) {
    const p = e.by;
    const setter = this.g.m.teams[e.win].rot[0];
    const scored=p?.team===e.win;
    const {score,opt}=this.g.m;
    const tight=Math.abs(score[0]-score[1])<=1 && Math.max(...score)>=opt.target-2;
    if(!e.over && !e.special && !tight && (e.rally??0)<5 && !(e.brokenRun>=3))
      return this.acknowledge(scored?p:setter,at,e,scored);
    if (scored) {
      const solo = this.star(p, at, e);
      return solo + (e.win === 0 ? this.team(p, at + solo, e) : 0);
    }
    const group = e.over ? ['jumpall', 'mosh', 'stackLow', 'dance', 'bowall']
      : ['stackTop', 'stackLow', 'row', 'wavechain', 'squad', 'jumpall', 'mosh', 'dance', 'saluteall'];
    const available = group.filter(k => this.teams.left.includes(k));
    const scene = this.pick(available.length ? available : group, 'error');
    if (available.length) {
      this.teams.left.splice(this.teams.left.indexOf(scene), 1);
      this.teams.played.push(scene);
    }
    // Allow the players to actually reach the group before the shot opens,
    // including after a replay where at is only a few frames.
    const start = Math.max(.5, at) + (SCENES[scene].lead ?? .8);
    return start - at + this.team(setter, start, e, scene);
  }
  // The scorer plays her scene. Returns its duration.
  star(p, at, e) {
    this.longRally=e.rally>=4;
    this.why = e.why === 'stuff' ? 'b' : e.info?.kind === 'tip' ? 't' : 'k'; const g = this.g, m = g.m, fx = g.fx, s = this.snd, T = this.tall, c = g.ch.get(p), big = e.special || e.over, lead = Math.max(.01, at - .02), card = this.card(p, big, true, pointKind(m,e,this.link)), J = cardOf(card), k = (g.book?.saw(p.key, card), this.view(card, big)), pg = PAGES[k], late = J.sign ? LATE[k] || 0 : 0, dur = (pg ? 4.3 : Math.max(3.9, Math.min(4.3, J.T + .35))) + late * .5, sg = p.team ? -1 : 1; this.log.push({ n: m.score[0] + m.score[1], p: p.key, card, shot: k });
    const an = g.an.get(p); an.card = { nm: card, J, t0: 1e9, T: J.T, at: 'cam' };
    c.signs = !!J.sign; g.scene_ = k;
    const mate=this.partner(p,e);
    let beat=m.score[0]+m.score[1];
    for (const q of m.players) if (q.on && q.team === p.team && q !== p) {
      const h = mate===q ? this.half(q) : null;
      this.play(q, h??'listen', h?cardOf(h):listen(q.key,beat++), h ? .95:.20, { T: 99, at: c });
    }
    m.widen?.(J.run ? 1 : 0);
    this.when(lead, () => {
      const wait = late || (!pg && !CAM[k].cut ? .28 : .02); this.play(p, card, J, wait, { T: J.T }); m.go(p, clamp(p.x + p.vx * .12, -4.3, 4.3), p.z + p.vz * .12, 3); const x0 = p.goal.x, z0 = p.goal.z, w = (t, fn) => this.when(t + wait, fn); p.goal.face = J.run ? 'dir' : 'cam'; for (const [t, sx, sz, v] of J.go || []) w(t, () => m.go(p, clamp(x0 + sx * sg, -4.3, 4.3), sg * clamp(Math.abs(z0) + sz, 1.0, 8.6), v, { face: J.run ? 'dir' : 'cam' }));
      for (const [t, H] of J.h || []) w(t + 2 * Math.sqrt(2 * H / 9.8), () => { s.land(clamp(.25 + H, 0, .8), g.pan(p)); fx.bits.dust(p.x, p.z, 4, .7); }); for (const t of J.thud || []) w(t, () => { s.boom(.42); fx.shake = Math.max(fx.shake, .5); fx.ring(p.x, .02, p.z + .3 * sg, 1.5, .34, '#fffaf0'); fx.bits.dust(p.x, p.z + .3 * sg, 9, 1.2); });
      if (!p.team) this.when(pg ? 1.7 : 1.35, () => g.shoot?.(e.over ? 'end' : 'point', p.d.name + (e.over ? '拿下最後一分' : e.why === 'stuff' ? '攔網得分' : e.why === 'ace' ? '發球得分' : '得分')));
      s.whoosh(.5); if (pg) this.page(k, p, dur, card); else g.dir.shot('cel', { p, K: CAM[k], T: dur, m: 0 });
    });
    this.line(p, at + (pg === 'u' && k !== 'photo' ? .62 : .8), e); return dur;
  }
  // whole pages out of the book
  page(k, p, dur, card) {
    const g = this.g, fx = g.fx, s = this.snd, T = this.tall, c = g.ch.get(p), col = this.col(p), hot = HOT[this.id(p)], us = !p.team, sd = Math.random() < .5 ? -1 : 1, F = [[0, 1], [1, 1], [1, 0], [0, 0]], U = (K, wait = .3) => this.when(wait, () => g.dir.shot('cel', { p, K, T: 5, m: 0 })), name = (x, y, h, o = {}) => [p.d.name, x, y, { h, c: hot, rot: -.07, ...o }], mx = q => sd > 0 ? q : q.map(a => [1 - a[0], a[1]]).reverse();
    if (k === 'splash') { fx.panel(0, F, dur, PANEL.splash(c, col, { a: sd * .30 }), { from: sd > 0 ? 'left' : 'right', full: true, no: p.d.no, quick: .34, words: [name(T ? .32 : .30, T ? .125 : .40, T ? .25 : .24, { late: .34 })] }); this.when(.34, () => { s.card(.9); s.boom(.45); fx.shake = .3; }); U(UNDER.splash, .5); }
    else if (k === 'strips') { // eyes, face, fist: three strips slam in one after the other
      const y = T ? [1.02, .755, .315, -.02] : null, L = T ? [[[-.02, y[0]], [1.02, y[0]], [1.02, y[1] + .035], [-.02, y[1] - .035]], [[-.02, y[1] - .050], [1.02, y[1] + .020], [1.02, y[2] - .035], [-.02, y[2] + .035]], [[-.02, y[2] + .020], [1.02, y[2] - .050], [1.02, y[3]], [-.02, y[3]]]] : [[[-.02, 1.02], [.30, 1.02], [.355, -.02], [-.02, -.02]], [[.312, 1.02], [.70, 1.02], [.645, -.02], [.367, -.02]], [[.712, 1.02], [1.02, 1.02], [1.02, -.02], [.657, -.02]]], P = [PANEL.eyes(c, col), PANEL.bust(c, sd, col, { a: .30, fov: T ? 20 : 22, y: -.09 }), PANEL.bust(c, -sd, col, { a: .64, d: 1.95, fov: T ? 34 : 40, y: -.20 })];
      L.forEach((q, i) => { const d = i * .30; fx.panel(i, q, dur - d, P[i], { from: T ? ((i % 2 ? 1 : -1) * sd > 0 ? 'right' : 'left') : i % 2 ? 'bottom' : 'top', quick: .16, delay: d, cover: i === 2, words: i === 2 ? [name(T ? .30 : .84, T ? .085 : .12, T ? .20 : .17)] : null }); this.when(d + .13, () => { s.card(.8); s.boom(.25 + i * .1); fx.shake = .22; }); }); U(UNDER.strips, 1.0); }
    else if (k === 'twins') { // two sides of one point: whoever made it, and whoever could not stop it
      const o = g.ch.get(this.loser(p).key ? this.loser(p) : p), q = this.loser(p), a = T ? [[-.02, 1.02], [1.02, 1.02], [1.02, .395], [-.02, .545]] : [[-.02, 1.02], [.66, 1.02], [.54, -.02], [-.02, -.02]], b = T ? [[-.02, .530], [1.02, .380], [1.02, -.02], [-.02, -.02]] : [[.675, 1.02], [1.02, 1.02], [1.02, -.02], [.555, -.02]]; fx.panel(0, a, dur, PANEL.bust(c, sd, col, { a: .34, fov: T ? 27 : 26, y: -.16, d: 1.5 }), { from: 'left', quick: .22, words: [name(T ? .26 : .16, T ? .60 : .14, T ? .22 : .20, { late: .15 })] }); fx.panel(1, b, dur - .42, PANEL.bust(o, -sd, us ? '#8fa6bd' : '#9fb4c6', { a: .40, fov: T ? 19 : 21, y: -.035, d: 1.5, up: .16 }), { from: 'right', quick: .22, delay: .42, cover: true, words: [[q.d.name, T ? .80 : .86, T ? .075 : .12, { h: T ? .14 : .13, c: HOT[this.id(q)], rot: -.05 }]] }); this.when(.2, () => { s.card(.9); fx.shake = .25; }); this.when(.62, () => { s.card(.7); s.boom(.3); fx.shake = .25; }); U(UNDER.twins, .9); }
    else if (k === 'photo') { // three snapshots drop onto the picture, taken as she goes
      U(UNDER.photo, 0); const J = cardOf(card), W_ = J.k.map(([a, d], i) => [a + Math.max(.17, d) + .10, J.k[i + 1]?.[0] ?? 9]).filter(([a, b]) => b > a), calm = t => { let b = t, bd = .48; for (const [x, y] of W_) { const q = clamp(t, x, y - .01), d = Math.abs(q - t); if (d < bd) { bd = d; b = q; } } return b; }, at = J.sign ? [.42, 1.28, 2.14].map(t => calm(t + .03) - .03) : [.42, 1.28, 2.14]; /* the shutter waits until a hand has arrived */ const Q = T ? [[.31, .735, -.09, .54], [.70, .515, .07, .54], [.34, .285, -.04, .54]] : [[.20, .60, -.08, .235], [.50, .45, .05, .235], [.80, .58, -.04, .235]], W = fx.W / fx.H, cams = [PANEL.body(c, (us ? 0 : Math.PI) + sd * .35, 2.35, '#bfe3f7'), PANEL.bust(c, sd, col, { a: .20, fov: 25, y: -.10 }), PANEL.splash(c, '#ffe08a', { a: -sd * .30 })];
      Q.forEach(([x, y, r, w], i) => { const t = at[i], h = w * W * 1.12, sh = [[-w / 2, h / 2], [w / 2, h / 2], [w / 2, -h / 2], [-w / 2, -h / 2]].map(([a, b]) => { const X = a * W, Y = b; return [x + (X * Math.cos(r) - Y * Math.sin(r)) / W, y + X * Math.sin(r) + Y * Math.cos(r)]; }); this.when(t, () => { fx.flash = Math.max(fx.flash, .55); s.shutter?.(); fx.panel(i, sh, dur - t, cams[i], { from: 'in', quick: .20, line: true, still: .05, frame: 1, words: i === 2 ? [name(T ? .72 : .80, T ? .165 : .17, T ? .18 : .16)] : null }); }); }); }
    else if (k === 'diagonal') { // one broad slash across the court
      U(UNDER.diagonal, 0); fx.panel(0, mx(T ? [[-.02, .640], [1.02, .860], [1.02, .420], [-.02, .200]] : [[.18, 1.02], [.62, 1.02], [.42, -.02], [-.02, -.02]]), dur, PANEL.bust(c, sd, col, { a: .26, fov: T ? 31 : 26, y: -.13, d: 1.6 }), { from: sd > 0 ? 'left' : 'right', quick: .20, drift: [sd * .010, sd * .004], words: [name(T ? .5 : .55, T ? (.265) : .16, T ? .25 : .22, { late: .22, rot: sd * .17 })] }); this.when(.18, () => { s.card(.9); s.boom(.4); fx.shake = .28; }); }
    else { // the number on her back, then she turns round
      const B = PANEL.back(c, col, { a: sd * .16 }); fx.panel(0, F, 1.62, B, { from: 'bottom', full: true, quick: .26 }); this.when(.26, () => { s.card(.8); s.boom(.35); fx.shake = .2; }); fx.panel(1, F, dur - 1.36, PANEL.splash(c, col, { a: -sd * .24 }), { from: sd > 0 ? 'right' : 'left', full: true, no: p.d.no, quick: .24, delay: 1.36, words: [name(T ? .68 : .30, T ? .125 : .40, T ? .24 : .24, { late: .30 })] }); this.when(1.58, () => { s.card(.9); s.boom(.45); fx.shake = .3; }); U(UNDER.number, .6); }
  }
  // the whole team: they come running while the picture is still on the scorer, and the camera opens up when they are there
  team(p, at, e, want) {
    const g = this.g, m = g.m, T_ = p.team, all = m.players.filter(q => q.on && q.team === T_ && q !== p); if (all.length < 5) return 0; const k = want || this.teams.draw(c => { const q = SCENES[c].pos, room = Math.abs(p.z) - (q[0][1] - Math.min(...q.map(a => a[1]))) - .5; return this.fresh('#' + c) * (e?.over ? (GRAND.has(c) ? 6 : .5) : 1) * (room < 0 ? Math.max(.03, 1 + room * 1.6) : 1); }), Z = SCENES[k], mir = Math.random() < .5 ? -1 : 1, sg = T_ ? -1 : 1;
    this.log.push({ n: m.score[0] + m.score[1], p: e?.by === p ? p.key : null, lead: p.key, team: k });
    this.note('#' + k); g.teamed = k;
    const lead = Z.lead ?? .80, P = (mir > 0 ? Z.pos : mirror(Z.pos)); let X = null;
    const alone = !g.an.get(p).card; const off = Math.max(m.rt - m.stR < .4 ? .47 : .02, at - lead); this.when(off, () => {
      const zs = P.map(q => q[1]), lx = Math.max(1.2, 4.35 - Math.max(...P.map(q => Math.abs(q[0])))), C = { x: clamp(p.x - sg * P[0][0], -lx, lx), z: sg * clamp(Math.abs(p.z) - P[0][1], .55 - Math.min(...zs), 10.8 - Math.max(0, Z.far || 0, ...zs)) }, W = P.map(q => ({ x: C.x + sg * q[0], z: C.z + sg * q[1] })); let best = null, bs = 1e9; const R = all.slice(), go = (i, sum, L) => { if (sum >= bs) return; if (i > 5) { bs = sum; best = L.slice(); return; } for (const q of R) if (!L.includes(q)) { L.push(q); const d = Math.hypot(q.x - W[i].x, q.z - W[i].z); go(i + 1, sum + d * d, L); L.pop(); } }; go(1, 0, [p]);
      const L = best, id = L.map((_, i) => i), ch = L.map(q => g.ch.get(q)); X = { L, c: ch, C: new THREE.Vector3(C.x, 0, C.z), m: mir, sg, s: ch.reduce((a, q) => a + q.scale, 0) / 6, at: P, slot: id, who: id, ord: id, n0: Math.floor(Math.random() * 5) }; const wait = at - off + .02;
      L.forEach((q, i) => { const start = i || alone ? 0 : Math.max(0, wait - .16 - Math.max(0, Math.hypot(q.x - W[i].x, q.z - W[i].z) - .25) / 3.6), f = P[i][2], yaw = f === 'in' ? Math.atan2(C.x - W[i].x, C.z - W[i].z) : f === 'go' ? 'dir' : (T_ ? Math.PI : 0) + f * Math.PI / 180, d = Math.hypot(q.x - W[i].x, q.z - W[i].z), J = Z.J(i, X), set = () => { q.tight = Z.tight || .6; m.go(q, W[i].x, W[i].z, clamp(d / Math.max(.3, wait - start - .1) * 1.35, 2.4, 6.2), { face: yaw }); this.play(q, k + i, { ...J, T: Z.T }, wait - start, { T: Z.T + 2.5, at: k === 'pat' && i ? ch[0] : f === 'in' ? null : 'cam', x: X }); for (const [t, H] of J.h || []) this.when(wait - start + t + 2 * Math.sqrt(2 * H / 9.8), () => { if (!i || i === 3) this.snd.land(clamp(.15 + H * .7, 0, .6) * (i ? .5 : 1), g.pan(q)); if (!i) g.fx.bits.dust(q.x, q.z, 3, .6); }); }; if (start > .01) this.when(start, set); else set(); });
      if (Z.go) this.when(wait, () => { for (const q of Z.go(.8, 1, X) ? L : [p]) q.snug = true; this.run = { t: m.rt, fn: () => { const u = m.rt - this.run.t; if (u > Z.T || m.state !== 'point') { this.run = null; return; } L.forEach((q, i) => { const w = Z.go(u, i, X); if (w) m.go(q, C.x + sg * w[0] * mir, C.z + sg * w[1], w[2], { face: w[3] === 'in' ? Math.atan2(C.x - q.x, C.z - q.z) : w[3] ?? q.goal.face }); }); } }; });
    });
    if (!T_) this.when(at + (Z.slow ? Z.slow[0] + .10 : Z.T * .56), () => g.shoot?.(e?.over ? 'end' : 'team', e?.over ? '贏下比賽的那一刻' : '全隊一起慶祝'));
    this.when(at, () => { if (!X) return; this.snd.whoosh(.42); g.dir.shot('grp', { p, c: X.C, K: X.camera || Z.K, T: Z.T, m: mir, face: T_ ? Math.PI : 0, keep: Z.keep }); }); for (const t of Z.hit || []) this.when(at + t, () => { const h = g.ch.get(p); this.snd.clap(0); g.fx.bits.sparks(h.wp[0].x, 1.62, h.wp[0].z + .2 * sg, 4, .30, '#ffd23e'); }); for (const t of Z.beat || []) this.when(at + t, () => { this.snd.clap(0); this.snd.boom(.25); g.fx.shake = Math.max(g.fx.shake, .32); }); if (Z.slow) this.when(at + Z.slow[0], () => g.slowmo(Z.slow[1], Z.slow[2])); return Z.T + (Z.slow ? Z.slow[2] * (1 - Z.slow[1]) : 0);
  }
}
kin(HANDS, UNDER, SIGNATURE);
