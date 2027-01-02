// Runs the story in the town: what comes next, who is out today, what happens when she meets somebody, and what it was worth.
import {earn,enroll,current,lineUp,ready as promoted,storyLabel} from './road.js';
import {trialDue,playQueue,recordDay,enterRoad,queueOpening,queueFinal,startRank,banner as longBanner} from './roadhub.js';
import {formats,formatOf,nextFormat,describe,setLabel,resumeOf} from './series.js';
import {encounter,levelLabel} from './match-level.js';
import { TEAMS, PLAYERS, SP_COL, RIVALS } from './config.js';
import { HELLO, CHAPTERS, AFTER, AGAIN, PROWL, GOALS_OF, FRIENDS, WORK, INFO, HALL, OFFICE, LIFT } from './saga.js';
import { STREET } from './streetfolk.js';
import { GOALS } from './street.js';
import { AREAS, COURTS } from './town.js';
import { HOME, PARTNER } from './growth.js';
import {epilogueSeason} from './closings.js';
import { Season } from './season.js';
import { seasonHub } from './seasonhub.js';
import { DRILLS } from './drill.js';
import { gainRow } from './locker.js';
import { face } from './faces.js';
import { wardrobe } from './wardrobe.js';
import { present, atlas, badge, reportCard } from './citybook.js';
import { Pro, STOPS, CIRCUIT, TASKS, GARDEN, LEVELS } from './pro.js';

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const CN = ['', '一', '二', '三', '四', '五', '六', '七', '八'], REST = 2; // a beaten team comes back after two other matches
const SVG = {
  map: '<svg viewBox="0 0 48 48" fill="none" stroke="#1b2a5c" stroke-width="3" stroke-linejoin="round"><path d="M5 11l12-5 14 5 12-5v31l-12 5-14-5-12 5z" fill="#8fd6a0"/><path d="M17 6v31M31 11v31"/><path d="M24 13c-4 0-7 3-7 6.500 0 5 7 11 7 11s7-6 7-11c0-3.500-3-6.500-7-6.500z" fill="#ff5436"/><circle cx="24" cy="19.500" r="2.600" fill="#fff"/></svg>',
  menu: '<svg viewBox="0 0 48 48" fill="none" stroke="#1b2a5c" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M9 7h25a5 5 0 0 1 5 5v30H14a5 5 0 0 1-5-5z" fill="#ffc832"/><path d="M9 37a5 5 0 0 1 5-5h25M17 14h13M17 21h9"/></svg>',
};

export class Tale {
  // io: { $, show, snd, save, growth, bond, world, load, street, league, drill, film, locker, six, wipe, home, photo }
  constructor(io) {
    this.io = io; const { $, snd } = io, d = io.save.d; const fresh=!d.saga; const S = this.S = d.saga = { ch: 0, st: 0, trio: [], at: [10, 11], n: {}, rest: {}, talk: {}, work: {}, info: {}, fights: 0, lost: 0, ...(d.saga || {}) }; const T3 = TEAMS.gale.six; if (S.trio.length !== 3 || S.trio[0] !== 'me' || new Set(S.trio).size < 3 || !S.trio.every(k => HOME.includes(k))) S.trio = ['me', ...[T3[0], T3[1], T3[2]].filter(k => k !== 'me').slice(0, 2)];
    if(fresh)enroll(S);
    if(!S.partner||S.partner==='me'||!HOME.includes(S.partner))
      S.partner=PARTNER.me||S.trio[1];
    this.pro=new Pro(io.save);
    this.season=new Season(io.save,this.pro);
    $('tWalk').onclick=()=>this.navigate();
    $('tProfile').onclick=()=>{snd.start();snd.card(.6);this.menu();};
    $('tMapB').innerHTML = SVG.map; $('tMenuB').innerHTML = SVG.menu; $('tMapB').onclick = $('tQuest').onclick = () => { snd.start(); snd.card(.6); this.map(); }; $('tMenuB').onclick = () => { snd.start(); snd.card(.6); this.menu('more'); };
  }
  get C() { return CHAPTERS[Math.min(this.S.ch, 6)]; }
  get done() { return this.S.ch >= 7; }
  get rank() { return Math.max(1, 8 - this.S.ch); }
  keep() { const h = this.io.world.hero?.p; if (h && h.x < 150 && this.io.world.on) this.S.at = [+h.x.toFixed(1), +h.z.toFixed(1)]; this.io.save.put(); }
  get opened() { const C = this.C, L = this.done ? ['park', 'river', 'roof', 'hill', 'beach'] : [...(CHAPTERS[this.S.ch - 1]?.open || [])]; if (!this.done && (this.S.st >= 2 || !C.gate)) for (const a of C.open) if (!L.includes(a)) L.push(a); return L; }
  // the words at the top of the picture
  get quest() { const S = this.S, C = this.C; if (this.done) return ['聯盟冠軍　衛冕第 '+(this.pro.d.defenses+1)+' 戰', '到球館迎戰'+TEAMS[this.pro.challenger].name]; const w = `第${CN[S.ch + 1]}章　${C.t}`; if(trialDue(S)||!promoted(S)&&S.st===3)return [w,longBanner(S)]; return [w, S.st <= 1 ? C.q1 || C.q2 : S.st === 2 ? C.q2 : `準備好了就去市民球館，對${TEAMS[C.rival].name}`]; }
  // for the banner on the title page
  ticket() {
    const {growth}=this.io, p=this.pro, lv=growth.at('me'), {overall}=p.ratings(growth);
    const target=this.done ? '衛冕第 '+(p.d.defenses+1)+' 戰' :
      trialDue(this.S)||this.S.st===3&&!promoted(this.S)?longBanner(this.S):
      this.S.st===3 ? '聯盟賽 · '+TEAMS[this.C.rival].name :
      this.S.st<2 && this.C.gate ? '挑戰'+TEAMS[this.C.gate.team].name : '會會'+TEAMS[this.C.rival].name;
    return {overall, rank:this.rank, role:LEVELS[p.role][1], lv:lv.lv, xp:lv.top?1:lv.xp/lv.need, target};
  }

  // ---------- coming in ----------
  async enter() {
    const { show, load, snd } = this.io; show('load'); await load(); const W = this.io.world, S = this.S; W.view = null; W.autoplay=!!S.road; if (W.us) W.leave(); await W.enter({ trio: S.trio, at: S.at, yaw: 0 }); show('town'); W.on = true; W.mode = 'walk'; W.cut = true; W.area = ''; snd.more(); W.ui();this.refresh(); if (W.goal && S.st) { const h = W.hero.p; h.yaw = h.goal.face = Math.atan2(W.goal[0] - h.x, W.goal[1] - h.z); W.rest(W.hero, h.yaw); } clearInterval(this.bi); this.bi = setInterval(() => { if (!W.on || W.view || W.mode !== 'walk' || document.hidden) return; let ch = 0; for (const k of S.trio) if (this.sta(k) < 1) { S.sta[k] = Math.min(1, this.sta(k) + .015); ch = 1; } if (ch) this.breath(); }, 4000); if(S.road?.queue.length)await playQueue(this); if (S.st === 0) this.begin(); else if (this.io.growth.back?.length) { const n = this.io.growth.back.map(k => PLAYERS[k].name); this.io.growth.back = []; this.note('升級改了', `現在點數不夠全學，每個人要選路線。${n.join('、')}的點數已經全部還給她們，可以重新選。`); }
  }
  async outro(kind,o={}){
    if(!this.io.encore)return;
    const W=this.io.world,S=this.S,mode=W.mode;
    if(mode==='walk'){W.mode='note';W.ui();}
    try{
      await this.io.encore.play({kind,ch:Math.min(6,S.ch),mate:S.partner,...o});
    }finally{
      if(W.on&&mode==='walk'){W.mode=mode;W.cut=true;W.calm=1.8;W.ui();}
    }
  }
  async begin() { const W = this.io.world, S = this.S; W.mode='note';W.ui();await new Promise(r => setTimeout(r, 700)); if (!W.on || W.view || S.st) return; if(current(S)){queueOpening(this);await playQueue(this);} if (!S.met) { S.met = 1; const T = TEAMS.gale, cap = T.cap && T.cap !== 'me' && HOME.includes(T.cap) ? T.cap : S.trio[2], g = S.trio.includes(cap) ? null : { id: 'cap', kind: 'talk', team: 'gale', keys: [cap], at: [W.hero.p.x, W.hero.p.z - 1.9], yaw: 0, d: 1, L: null }; if (g) { W.cast.set('cap', g); await W.wake(g); } const mate = S.trio.find((k, i) => i && k !== cap); await W.say(HELLO(PLAYERS.me.name).map(([k, ...r]) => [k === 'cap' ? cap : k === 'mate' ? mate : k, ...r]), g?.L ? g : null); if (g) W.send(g); } await W.say(this.cast3(this.C.start)); S.st = this.C.gate ? 1 : 2; this.keep(); this.refresh(); this.io.snd.stamp?.(4);
    if(!S.road)await this.outro('start');
    else if(trialDue(S))this.routeHub(); }
  // lines written for the setter and the quick one are spoken by whoever is there
  cast3(L) { const T = this.S.trio, s = PLAYERS[T[2]].pos === '舉球' ? 2 : 1, sub = { setter: T[s], quick: T[3 - s] }; return L.map(([k, ...r]) => [sub[k] || k, ...r]); }
  resting(id) { const r = this.S.rest[id]; return r !== undefined && this.S.fights - r < REST; }
  won(id) { return this.S.n[id]?.w || 0; }

  // ---------- who is out today ----------
  refresh() {
    const world=this.io.world;
    for(const w of world.us||[])world.io.outfit?.(w);
    for(const g of world.cast.values())if(g.L)for(const w of g.L)world.io.outfit?.(w);
    const W = this.io.world, S = this.S, C = this.C, O = this.opened, L = [], T = W.town; T.open(O);T.light(this.pro.hour); const add = g => L.push(g), inArea = (at) => { const a = AREAS.find(q => at[0] >= q.r[0] && at[0] < q.r[2] && at[1] >= q.r[1] && at[1] < q.r[3]); return !a || !['park', 'river', 'roof', 'hill', 'beach'].includes(a.id) || O.includes(a.id); };
    let goal = null; if (!trialDue(S)&&!this.done && S.st === 1 && C.gate) { const G = C.gate, t = TEAMS[G.team]; add({ id: 'gate', kind: 'foe', role: 'gate', team: G.team, keys: this.tri(G.team), at: G.at, yaw: G.yaw, row: G.row, court: G.court, goal: G.goal, icon: 'main', name: t.name }); goal = G.court === 'roof' ? OFFICE : G.at; if (G.court === 'roof' && W.hero?.p.x > 150) goal = G.at; }
    if (!trialDue(S)&&!this.done && S.st === 2) { const F = C.foe; add({ id: 'foe', kind: 'foe', role: 'foe', team: C.rival, keys: F.tri, at: F.at, yaw: F.yaw, court: C.court, goal: F.goal, icon: 'main', name: TEAMS[C.rival].name }); goal = F.at[0] > 150 && !(W.hero?.p.x > 150) ? OFFICE : F.at; }
    if (S.st >= 3 || this.done || trialDue(S)) goal = W.hero?.p.x > 150 ? LIFT : HALL;
    const busy = !this.done && S.st === 1 ? C.gate?.team : null; for (const id of STREET) if (this.won(id) && id !== busy && !this.resting(id)) { const A = AGAIN[id], n = this.won(id) + (S.n[id].l || 0); add({ id, kind: 'foe', role: 'again', team: id, keys: this.tri(id), at: A.at, yaw: A.yaw, chase: A.chase, court: this.courtNear(A.at), goal: A.goals[n % A.goals.length], icon: A.chase ? 'chase' : 'foe', name: TEAMS[id].name }); }
    for (let i = 0; i < Math.min(S.ch, 7); i++) { const id = RIVALS[i]; if (this.resting(id) || !inArea(PROWL[id].at)) continue; const c = this.courtNear(PROWL[id].at), G = GOALS_OF[c], n = this.won(id) + (S.n[id]?.l || 0); if ((i + S.fights) % 3 === 2 && !this.done) continue; /* not all of them every day */ add({ id, kind: 'foe', role: 'again', team: id, keys: CHAPTERS[i].foe.tri, at: PROWL[id].at, yaw: PROWL[id].yaw, chase: i % 3 === 1, court: c, goal: G[n % G.length], icon: i % 3 === 1 ? 'chase' : 'foe', name: TEAMS[id].name }); }
    const c = Math.min(S.ch, 6); FRIENDS[c].forEach((f, i) => { const id = c + '-' + i; if (S.talk[id] || S.trio.includes(f.k) || !inArea(f.at) || S.st < 1) return; add({ id: 'f' + id, tid: id, kind: 'talk', role: 'friend', data: f, team: 'gale', keys: [f.k], at: f.at, yaw: f.yaw, icon: 'gift', name: PLAYERS[f.k].name }); });
    if (!S.work[c] && S.st >= 1 && !(S.st === 1 && C.gate?.team === 'st_work')) { const w = WORK[c]; add({ id: 'w' + c, kind: 'talk', role: 'work', data: w, team: w.team, keys: [w.k], at: [-28.6, -4.3], yaw: -20, icon: 'gift', name: PLAYERS[w.k].name }); }
    if (!this.done) INFO[c].forEach((q, i) => { if ((S.info[c] || []).includes(i) || !inArea(q.at) || S.st < 1) return; add({ id: 'i' + c + '-' + i, kind: 'item', role: 'info', data: q, i, at: q.at, icon: 'info', name: q.n }); });
    add({id:'atelier',role:'shop',kind:'door',at:[-18.36,27.8],r:1.88,y:2.42,icon:'door',name:'海風選物',verb:'試穿'});
    add({ id: 'cart', kind: 'door', role: 'cart', at: [-2.9, 20.6], r: 1.7, y: 2.9, icon: 'door', name: '咖啡車', verb: '點餐' }); add({ id: 'sleep', kind: 'door', role: 'sleep', at: [38, -7.0], r: 2.0, y: 2.9, icon: 'door', name: '宿舍' }); add({ id: 'hall', kind: 'door', role: 'hall', at: HALL, r: 2.6, y: 3.4, icon: S.st >= 3 && !this.done ? 'main' : 'door', name: '市民球館' }); if (O.includes('roof') || S.ch === 3 && S.st >= 1) { add({ id: 'lift', kind: 'door', role: 'lift', at: OFFICE, r: 2.2, y: 3.0, icon: S.ch === 3 && S.st < 3 ? 'main' : 'door', name: '搭電梯上天台' }); add({ id: 'liftB', kind: 'door', role: 'liftB', at: LIFT, r: 2.0, y: 2.9, icon: 'door', name: '搭電梯下樓' }); }
    for(const id of CIRCUIT) if(id==='plaza'||O.includes(id)){
      const q=STOPS[id], f=this.pro.fixture(id);
      add({id:'pk-'+id,role:'court',kind:'door',court:id,team:f.team,at:q.at,r:2.45,y:2.48,
        name:q.n+' · '+f.stage,verb:'約戰',icon:'pk'});
    }
    if(O.includes('park')){
      add({id:'park-rest',role:'bench',kind:'door',at:GARDEN.rest,r:1.9,y:2.1,icon:'rest',name:'池畔涼亭',verb:'小歇'});
      add({id:'park-pair',role:'practice',kind:'door',at:GARDEN.practice,r:2.3,y:2.35,icon:'train',name:'公園晨練',verb:'約練'});
    }
    if (goal && goal[0] < 150 && W.hero?.p.x > 150) goal = LIFT; W.people(L); W.goal = goal;
    const last=this.pro.d.diary[0];
    if(W.recent!==last){W.banterNo=-1;W.banterAt=0;W.recent=last;}
    W.fatigue=S.sta;
    this.banner(); T.table(this.table()); if (S.st >= 1 && !S.tip) this.teach();
  }
  tri(id) { const T = TEAMS[id]; return [T.six[1], T.six[0], T.six[3]]; }
  courtNear(at) { let b = 'plaza', bd = 1e9; for (const k in COURTS) { const c = COURTS[k], d = Math.hypot(c.x - at[0], c.z - at[1]); if (d < bd && (k !== 'roof' || at[0] > 150)) { bd = d; b = k; } } return b; }
  table() { const L = [...RIVALS].reverse(); L.splice(this.rank - 1, 0, 'gale'); return L.map(id => ({ n: TEAMS[id].name, us: id === 'gale' })); }
  // how much breath somebody has left, 0..1; it goes with her from one match to the next
  sta(k) { return this.S.sta?.[k] ?? 1; }
  spend(E) { const S = this.S; S.sta = S.sta || {}; for (const k in E || {}) if (HOME.includes(k)) S.sta[k] = Math.round(Math.max(.08, Math.min(this.sta(k), E[k] + .12)) * 100) / 100; this.breath(); }
  bar(k) { const v = this.sta(k), u = el('u', v < .25 ? 'lo' : v < .5 ? 'md' : ''), i = el('i', 'v'); i.style.width = Math.round(v * 100) + '%'; u.append(i); return u; }
  breath() {
    const value=Math.round(100*this.sta('me'));
    const meter=this.io.$('tSta');
    meter.setAttribute('aria-label','主角體力 '+value+'%');
    meter.replaceChildren(el('span','','體力'),this.bar('me'),el('b','',value+'%'));
  }
  // a cup at the cart; a night at home
  async on_cart() { const { growth, snd } = this.io, S = this.S, c = 10, ok = growth.d.money >= c, full = S.trio.every(k => this.sta(k) > .97), v = await this.sheet('咖啡車', [[`三杯熱可可　${c} 萬`, full ? '大家都很有精神' : ok ? '三個人的體力都恢復一半' : `經費不夠，現在有 ${growth.d.money} 萬`, 'go', full || !ok ? 'big off' : 'big']], { x: '先不要' }); if (v !== 'go' || full || !ok) return; growth.d.money -= c; S.sta = S.sta || {}; for (const k of S.trio) S.sta[k] = Math.min(1, this.sta(k) + .5); snd.stamp?.(4); this.keep(); this.breath(); this.toast(['好喝！體力恢復了']); }
  on_shop(){wardrobe(this);}
  async on_sleep() { const S = this.S, W = this.io.world, v = await this.sheet('宿舍', [['睡一覺', '全隊體力全滿，明天再出門', 'go', 'big']], { x: '還不想睡' }); if (v !== 'go') return; await this.io.wipe(() => { S.sta = {}; S.day = (S.day || 1) + 1; this.pro.morning();S.rest = {}; W.hero.p.x = 38; W.hero.p.z = -4.6; W.rest(W.hero, 0); W.cut = true; W.calm = 2; }); this.keep(); this.refresh(); this.news(`第 ${S.day} 天`); }
  banner() { this.breath();badge(this); const { $, growth } = this.io, [a, b] = this.quest, q = $('tQuest'), r = el('span', 'rk'); r.append(document.createTextNode(this.rank), el('small', '', '名')); const t = el('span'); t.append(el('small', 'ch', a), el('b', '', b)); q.replaceChildren(r, t); $('tMenuB').classList.toggle('new', growth.open() > 0); }

  // ---------- she stands in front of something ----------
  async act(g, touched) {
    if (this.busy) return; const W = this.io.world; if (W.mode !== 'walk') return; if(!['lift','liftB'].includes(g.role))this.departure=null;W.stopGuide();this.busy = true; try { await this['on_' + g.role](g, touched); } catch (e) { console.error(e); W.hush(); } finally { this.busy = false; }
  }
  saw() { this.io.snd.alert?.() ?? this.io.snd.stamp?.(3); navigator.vibrate?.([20, 30, 20]); }
  async on_gate(g) { const C = this.C, W = this.io.world, again = this.S.n[g.team]?.l && !this.won(g.team); this.io.snd.stamp?.(4); if (!again) await W.say(C.gate1, g, { stay: 1 }); else await W.say([[g.keys[0], '又來了？好，再打一場！', 'promise', 'grin', 'bold']], g, { stay: 1 }); await this.fight(g, { win: C.gate2, lose: C.gate3 }); }
  async on_foe(g) { const C = this.C, W = this.io.world; this.io.snd.stamp?.(4); await W.say(C.foe1, g, { stay: 1 }); await this.fight(g, { win: C.foe2, lose: C.foe3, story: 1 }); }
  async on_again(g, touched) { const W = this.io.world, A = AGAIN[g.team], [k, t] = A ? A.a : [g.keys[0], '又見面了。上次的球，我還記得。']; this.io.snd.stamp?.(3); await W.say([[k, t, 'call', 'grin', 'bold']], g, { stay: 1 }); await this.fight(g, A ? { win: [[A.w[0], A.w[1], 'offer', 'laugh', 'grin']], lose: [[A.l[0], A.l[1], 'offer', 'warm', 'shy']] } : { win: [[g.keys[0], '……比上次更重了。', 'short', 'smirk', 'grin']], lose: [[g.keys[0], '這次是我們的。', 'own', 'grin', 'bitter']] }, g.st !== 'run' && !touched ? 1 : g.st !== 'run'); }

  async on_bench(){
    const d=this.pro.d,day=this.S.day||1,W=this.io.world;
    if(d.benchDay===day)return this.note('池畔涼亭','今天在這裡休息過了。要完全恢復體力，可以回宿舍睡一覺。');
    const needs=this.S.trio.some(k=>this.sta(k)<.99);
    if(!needs)return this.note('池畔涼亭','大家都精神飽滿。打完球再來這裡歇一會吧。','每天可免費恢復 40% 體力');
    if(await this.sheet('池畔涼亭',[['一起休息','出賽三人體力 +40%　每天一次','rest','big']])!=='rest')return;
    const mate=this.S.trio.slice(1).sort((a,b)=>this.sta(a)-this.sta(b))[0];
    const tired=this.sta(mate)<.5;
    await W.say([[mate,tired?'呼，腿快沒力了。這邊好涼。':'妳看，池子旁邊那個位子剛好沒人。','offer',tired?'shy':'smile','warm'],
      ['me','來，水給妳。休息一下再走。','nod','smile','warm']]);
    this.S.sta ||= {};
    for(const k of this.S.trio)this.S.sta[k]=Math.min(1,this.sta(k)+.4);
    d.benchDay=day;this.keep();this.breath();await this.outro('rest',{mate});this.toast(['出賽三人恢復體力']);
  }
  async on_practice(){
    const W=this.io.world;
    const k=await this.sheet('選一位晨練搭檔',HOME.filter(k=>k!=='me').map(k=>[PLAYERS[k].name+'　'+PLAYERS[k].pos,
      '默契 '+this.io.bond.lv(k)+'　已完成 '+(this.pro.d.pairs[k]||0)+' 次',k]));
    if(!k)return;
    const mate=PLAYERS[k], t=this.S.trio;
    const other=t.find(m=>m!==k&&m!=='me'&&PLAYERS[m].pos==='舉球')||t.find(m=>m!==k&&m!=='me');
    const group=['me',k,other];
    W.mode='note';W.ui();
    await W.trio(group,null,W.hero.p.yaw);this.S.trio=group;this.keep();this.refresh();
    const cue=mate.pos==='舉球'?'妳留在邊線，我把球托高一點。':mate.pos==='自由'?'我來接第一球，下一球就交給妳了。':PLAYERS.me.pos==='舉球'?'一看到我助跑，就把球給我。':'我會跟在妳後面，救到球就喊我。';
    await W.say([[k,cue,'call','grin','bold'],['me','好！先來一球試試。','nod','smile','warm']],null,{stay:1});
    await this.on_court({court:'park',buddy:k});
  }
  // The little challenge desk belongs to this ground, even on a day
  // when its captain is already somewhere else in the main story.
  async on_court(desk) {
    const W=this.io.world,k=desk.court,f=this.pro.fixture(k);
    if(k!=='plaza'&&!this.opened.includes(k))return;
    if(desk.buddy)Object.assign(f,{team:STOPS.park.team,stage:'雙人配合',goal:'first'});
    const r=CHAPTERS.find(c=>c.rival===f.team);
    const g={id:'guest',kind:'foe',role:desk.buddy?'practice':'tour',name:TEAMS[f.team].name,court:k,...f,buddy:desk.buddy,
      keys:r?r.foe.tri:this.tri(f.team),at:[COURTS[k].x,COURTS[k].z-5.5],yaw:0,shut:1};
    W.mode='note';W.ui();
    try {
      await this.fight(g,null,true);
    } finally {
      if(g.L)W.send(g);
      if(W.on&&W.mode!=='walk')W.hush();
    }
  }

  // ---------- the card before a street match ----------
  card(g, back) {
    const { $, snd, growth } = this.io, B = $('tCard'), G = GOALS[g.goal], T = TEAMS[g.team]; this.io.world.io.$('tBox').classList.add('hide'); return new Promise(res => {
      const draw = pick => {
        const top = el('div', 'kF'); top.style.setProperty('--f', T.col.main); top.append(el('h3', '', T.name), el('p', '', T.hint.replace(/。?$/, '。'))); const fs = el('div', 'kW'); for (const k of g.keys) { const c = el('span'); c.append(face(k), el('b', '', PLAYERS[k].name)); fs.append(c); } top.prepend(fs);
        const mid = el('div', 'kG'); mid.append(el('small', '', levelLabel(encounter(growth,g.team,{street:g},this.S.ch))), el('b', '', G.n), el('small', 'lo', G.how + (G.T > 1 ? `對方先拿 ${G.T} 分就輸。` : '')));
        const us = el('div', 'kU'), row = el('div', 'kW'); this.S.trio.forEach((k, i) => { const b = el('button', pick === i ? 'on' : ''); b.append(face(k), el('b', '', PLAYERS[k].name), el('i', '', growth.at(k).lv + '級'), this.bar(k)); if (!i||g.buddy===k) b.classList.add('fix'); b.onclick = () => { if (!i||g.buddy===k) return; snd.tap(); draw(pick === i ? undefined : i); }; row.append(b); }); us.append(row); const parts = [top, mid, us];
        const job=this.pro.task, pitch=el('button','pAssign');
        pitch.append(el('span','',STOPS[g.court].n+'　'+(g.stage||'三對三')),
          el('b','', '我的分工　'+job.label+' × '+job.goal));
        if(g.buddy)pitch.append(el('small','',`和${PLAYERS[g.buddy].name}連續觸球一次，默契 +6、兩人經驗 +12`));
        pitch.lastElementChild.classList.toggle('pairHelp',!!g.buddy);
        pitch.onclick=()=>{const keys=Object.keys(TASKS);this.pro.pick(keys[(keys.indexOf(this.pro.d.job)+1)%keys.length]);snd.tap();draw(pick);};
        parts.splice(1,0,pitch);
        if (pick !== undefined) { const P = el('div', 'kP'); for (const k of HOME) if (!this.S.trio.includes(k)) { const b = el('button'); b.append(face(k), el('b', '', PLAYERS[k].name), el('i', '', growth.at(k).lv + '級')); b.onclick = () => { snd.card(.7); this.S.trio[pick] = k; this.swap = true; draw(); }; P.append(b); } parts.push(P); } else parts.push(el('p', 'kH', '點隊友的臉，可以換人上場。'));
        const r = el('div', 'kR'); if (back) { const b = el('button', 'go alt', '先不要'); b.onclick = () => { snd.tap(); res(0); }; r.append(b); } const o = el('button', 'go', '開打！'); o.onclick = () => { snd.go(); res(1); }; r.append(o); parts.push(r); B.replaceChildren(...parts);
      }; draw(); B.className = 'vsC'; snd.whoosh(.8); snd.boom?.(.5);
    }).then(v => { if (!v) B.classList.add('hide'); else B.classList.add('go_'); return v; });
  }
  async fight(g, words, back) {
    const { world: W, snd, street, wipe } = this.io, S = this.S; W.mode = 'foe'; W.meeting=g.L; W.ui(); const go = await this.card(g, back); if (this.swap) { this.swap = false; const h = W.hero.p; await W.trio(S.trio, null, h.yaw); W.cut = false; }
    if (!go) { W.hush(); W.calm = 4; g.st = 'back'; this.keep(); this.refresh(); return; }
    if(g.role==='tour'||g.buddy){
      await W.wake(g);
      if(!g.L){W.hush();return;}
    }
    const pos = [W.hero.p.x, W.hero.p.z]; const L = [...W.us, ...g.L], us = this.line(S.trio, 'gale'), them = this.line(g.keys, g.team); const body = W.lend(L);
    const rec = (g.role==='tour'||g.buddy)?this.pro.d.visits[g.court]:(S.n[g.team] = S.n[g.team] || { w: 0, l: 0 });
    const r = await street(g.team, { town: W.town, court: g.court, goal: g.goal, tour:g.role==='tour', stage:g.stage, buddy:g.buddy, us, them, role:g.role,step:g.step,levelGoal:g.levelGoal,sta: Object.fromEntries(HOME.map(k => [k, this.sta(k)])), body, level: this.io.save.d.lv, seed: (Date.now() ^ S.fights * 7919) >>> 0 }, (won,game) => this.pay(g, won, rec, game));
    const adv=!!r.adv;
    if(r.quit)this.spend(r.sta);
    this.io.$('tCard').classList.add('hide'); W.back(L); W.mode = 'talk'; W.place(g); { const y = Math.atan2(g.at[0] - pos[0], g.at[1] - pos[1]); W.us.forEach((w, i) => { const s = i === 1 ? -1 : 1, q = i ? { x: pos[0] + Math.cos(y) * s * .95 - Math.sin(y) * .5, z: pos[1] - Math.sin(y) * s * .95 - Math.cos(y) * .5 } : { x: pos[0], z: pos[1] }; if (i) W.town.clear(q); w.p.x = q.x; w.p.z = q.z; W.rest(w, y); }); } this.io.show('town'); if (r.quit || !words) { W.hush(); W.calm = 4; } else { await W.say(r.won ? words.win : words.lose, g); }
    if(!r.quit&&(words||g.buddy)){
      const opts={won:!!r.won,court:g.court};
      if(g.buddy)await this.outro('buddy',{...opts,mate:g.buddy});
      else if(g.role==='again')await this.outro('again',{...opts,team:g.team,mate:g.keys[0]});
      else if(g.role==='gate'||g.role==='foe')await this.outro(g.role,opts);
    }
    if (this.sta('me') < .35) this.toast(['大家累了，去咖啡車或宿舍休息一下']); W.calm = 3; if (adv) { this.refresh(); snd.fanfare?.(true); this.news(S.st === 2 && this.C.open.length ? AREAS.find(a => a.id === this.C.open.at(-1))?.n + '可以去了' : S.st === 3 ? '球館見' : ''); } else this.refresh(); this.keep();
  }
  // three names in the order the match wants them: who sets, who hits, and four who are not there
  line(L, team) { const s = L.find(k => PLAYERS[k].pos === '舉球') || [...L].sort((a, b) => PLAYERS[b].rec + PLAYERS[b].spd - PLAYERS[a].rec - PLAYERS[a].spd)[0], h = L.filter(k => k !== s), F = (team === 'gale' ? HOME : TEAMS[team].six).filter(k => !L.includes(k) && k !== TEAMS[team].libero); while (F.length < 3) F.push(TEAMS[team].libero); return [s, h[0], F[0], h[1], F[1], F[2]]; }
  // what it was worth
  pay(g, won, rec, game) {
    if(game.payout)return game.payout;
    const first=!rec.w, report=this.pro.finish(game,won); const S = this.S, m = { easy: 1, normal: 1.15, hard: 1.3 }[this.io.save.d.lv] || 1, base = (won ? 46 : 20) * m * (first ? 1.35 : 1), got = {}; for (const k of S.trio) got[k] = base; got.me+=(report?.xp||0);
    const cash=(won?20+5*S.ch:5)+(report?.cash||0), tour=g.role==='tour'||g.buddy;
    // A challenge at the sign can never replace a main-story victory.
    const adv=g.role==='foe'||(g.role==='gate'&&won);
    S.fights++;
    if(!tour){rec[won?'w':'l']++;if(won)S.rest[g.team]=S.fights;}
    if(adv)S.st=g.role==='gate'?2:3;
    this.spend(game.breath());
    if(report?.partner)this.io.bond.add(report.partner,report.bond);
    if(report?.link){
      this.io.bond.add(g.buddy,6);got[g.buddy]+=12;
    }
    const L = this.io.growth.give(earn(game,got)); this.io.growth.d.money += cash; const plus = won && first && g.role === 'gate' ? S.trio.filter(k => this.io.growth.extra(k)) : []; for (const k of S.trio) this.io.bond.add(k, won ? 3 : 2); this.io.save.put(); return game.payout={ L, cash, plus, report, adv }; }

  // ---------- friends, colleagues, clues ----------
  async talk2(g, d) { const W = this.io.world, { growth, bond } = this.io; await W.say(d.lines, g, { stay: 1 }); const i = await W.ask(d.q, d.a, g), A = d.a[i]; await W.say([A.say], g); const xp = {}; for (const k in A.xp || {}) xp[k === 'me' ? this.S.trio[0] : k] = A.xp[k]; if (A.us) for (const k of this.S.trio) xp[k] = A.us; const L = growth.give(xp); if (A.bond) for (const k in A.bond) bond.add(k, A.bond[k]); if (A.team) for (const k of HOME) bond.add(k, A.team); if (A.cash) growth.d.money += A.cash; this.toast([...L.map(q => `${PLAYERS[q.k].name} 經驗 +${q.n}${q.to.lv > q.from.lv ? `　升到 ${q.to.lv} 級！` : ''}`), ...(A.cash ? [`經費 +${A.cash} 萬`] : []), ...(A.bond || A.team ? ['默契變好了'] : [])]); this.io.snd.stamp?.(4); return i; }
  async on_friend(g) {
    const option=await this.talk2(g,g.data),[ch,i]=g.tid.split('-').map(Number);
    this.S.talk[g.tid]=1;g.icon='';g.shut=1;this.keep();
    await this.outro('friend',{ch,option,mate:g.data.k,slot:g.data.slot??i});
    this.refresh();
  }
  async on_work(g) {
    const option=await this.talk2(g,g.data),ch=Math.min(this.S.ch,6);
    this.S.work[ch]=1;this.keep();
    await this.outro('work',{ch,option,mate:g.data.k});
    this.refresh();
  }
  async on_info(g) { const S = this.S, c = Math.min(S.ch, 6), L = S.info[c] = S.info[c] || []; if (!L.includes(g.i)) L.push(g.i); this.io.snd.card(.7); await this.note(g.data.n, g.data.t, `看穿${TEAMS[this.C.rival].name}　${L.length} / 3`); this.keep(); this.refresh(); }
  // a sheet of paper with something on it
  note(h, t, s) { const { $, snd } = this.io, W = this.io.world, B = $('tCard'); W.mode = 'note'; W.ui(); return new Promise(r => { const p = el('div', 'nt'); p.append(el('h3', '', h), el('p', '', t), ...(s ? [el('small', '', s)] : [])); const b = el('button', 'go', '知道了'); b.onclick = () => { snd.tap(); B.classList.add('hide'); W.mode = 'walk'; W.calm = 1; W.ui(); r(); }; p.append(b); B.replaceChildren(p); B.className = 'ntC'; }); }
  // the first steps: how to walk, and that the marks over people's heads mean something
  teach() { const { $ } = this.io, W = this.io.world, h = W.hero.p, x = h.x, z = h.z; let e = $('tHint'); if (!e) { e = el('div'); e.id = 'tHint'; e.innerHTML = '<svg viewBox="0 0 64 64" fill="none" stroke="#1b2a5c" stroke-width="3.500" stroke-linejoin="round"><circle cx="32" cy="24" r="19" fill="rgba(255,255,255,.55)" stroke="#fff"/><path d="M29 60c-7-6-13-13-11-16 2-2 6 1 8 4V25c0-5 7-5 7 0v12c6-2 17 1 17 8 0 6-2 10-4 15z" fill="#ffe2cf"/></svg><p></p>'; $('town').append(e); } e.lastChild.textContent = '左邊滑動走路，右邊滑動看四周'; e.classList.remove('hide'); clearInterval(this.tt); let n = 0; this.tt = setInterval(() => { if (!W.on || !W.hero) return; const d = Math.hypot(W.hero.p.x - x, W.hero.p.z - z); if (!n && d > 5) { n = 1; e.lastChild.textContent = '跟著黃色箭頭走，碰到人就能聊天或開打'; e.classList.add('two'); } if (n && ++n > 16 || W.mode !== 'walk') { clearInterval(this.tt); e.classList.add('hide'); if (n) { this.S.tip = 1; this.keep(); } } }, 400); }
  toast(L) { if (!L.length) return; const { $ } = this.io; let e = $('tToast'); if (!e) { e = el('div'); e.id = 'tToast'; $('town').append(e); } e.replaceChildren(...L.map(t => el('span', '', t))); e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); }
  news(t) { if (!t) return; const e = this.io.$('tPlace'); e.textContent = t; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); }

  // ---------- doors ----------
  sheet(h, L, o = {}) { const { $, snd } = this.io, W = this.io.world, B = $('tCard'); W.mode = 'note'; W.ui(); return new Promise(r => { const p = el('div', 'mn'); p.append(el('h3', '', h)); for (const [t, w, v, c] of L) { const b = el('button', c || ''); b.append(el('b', '', t), ...(w ? [el('small', '', w)] : [])); b.onclick = () => { snd.go(); end(v); }; p.append(b); } const x = el('button', 'x', o.x || '回鎮上'); const end = v => { B.classList.add('hide'); W.mode = 'walk'; W.calm = 1.2; W.ui(); r(v); }; x.onclick = () => { snd.tap(); end(); }; p.append(x); B.replaceChildren(p); B.className = 'mnC'; }); }
  routeHub(){return enterRoad(this);}
  async on_hall() {
    const S = this.S, C = this.C, T = TEAMS[C.rival], ready = this.done || S.st >= 3, n = (S.info[Math.min(S.ch, 6)] || []).length, A = this.done ? [['衛冕戰　對'+TEAMS[this.pro.challenger].name,`已成功衛冕 ${this.pro.d.defenses} 次，七戰一輪獎金 170 萬`,'title','big'],['打一場', '找聯盟裡任何一隊', 'any']] : ready ? [[`名次賽　對${T.name}`, levelLabel(encounter(this.io.growth,C.rival,{saga:1},S.ch))+'　看穿 '+n+' / 3', 'go', 'big']] : [['名次賽', S.st <= 1 ? '先照上面的目標做' : `先去見見${T.name}`, 'no', 'big off']];
    const paused=resumeOf(this.io.save.d,this.done?this.pro.challenger:C.rival,this.done?{saga:1,defend:1,season:1+Math.floor(this.pro.d.defenses/7)}:{saga:1});
    const best=paused?.best||formatOf(this.io.save.d.best);
    if(paused&&ready)A[0][1]='接續比賽　'+setLabel(paused)+'　'+(paused.live?.score.join(' – ')||'局間');
    if(!paused&&ready&&S.road&&promoted(S)&&!this.done){
      const lineup=lineUp(S,this.io.save.d.six||TEAMS.gale.six);
      A[0][1]+=lineup.starter?'　妳先發':'　妳替補，最晚打完三分上場';
    }
    if(!promoted(S))A[0]=[longBanner(S),storyLabel(S),'long','big'];
    else if(!this.done)A.push([S.road?'本章戰績':'長篇生涯',S.road?storyLabel(S):'保留進度，展開 20 話長篇賽程','long']);
    const v = await this.sheet('市民球館', [...A, ...(paused?[]:[['賽制　'+formats[best]+' ↻',describe(best)+'。點一下切換。','best']]), ['職業球季　'+this.season.fixtureName,this.season.subtitle,'season'], ['練球', '發球、接扣球、托球。練得好有經驗', 'dr'], ['排先發', '決定哪六個人先上場', 'six']]); if(v==='best'){this.io.save.d.best=nextFormat(best);this.io.save.put();return this.on_hall();}if(v==='season')return this.seasonHub(); if (v === 'no') return this.on_hall(); if (v === 'six') { this.keep(); return this.io.six(() => this.resume()); } if (v === 'any') { this.keep(); this.leave(); return this.io.pick(); }
    if (v === 'dr') { const k = await this.sheet('練球', Object.keys(DRILLS).map(k => [DRILLS[k].n, DRILLS[k].how.split('\n')[0], k])); if (!k) return; this.keep(); const L = this.away(); await this.io.drill(k); this.io.world.back(L); this.resume(); return; }
    if(v==='long')return this.routeHub();
    if(v==='go')return S.road?startRank(this):this.official();
    if(v==='title'&&this.done) {
      const W=this.io.world;this.keep();
      const L=this.away(),id=this.pro.challenger;
      const r=await this.io.league(id,{saga:1,defend:1,season:1+Math.floor(this.pro.d.defenses/7),
        sta:Object.fromEntries(HOME.map(k=>[k,this.sta(k)]))});
      if(r.quit)this.spend(r.sta);W.back(L);this.resume();this.keep();
      if(!r.quit)await this.outro('defend',{won:!!r.won});
      if(!r.quit)this.news(r.won?'衛冕成功　'+this.pro.d.run+' 連勝':'再挑戰　'+TEAMS[id].name);
    }
  }
  // steps out of the town for a while: the picture, the people and the lens belong to something else
  away() { const W = this.io.world; const L = [...W.us]; for (const g of [...W.cast.values()]) W.send(g); W.lend(L); return L; }
  resume() { const W = this.io.world; W.on = true; W.mode = 'walk'; W.cut = true; W.calm = 1.5; this.io.show('town'); W.ui(); this.refresh(); }
  leave() { const W = this.io.world; if (W.on) this.keep(); W.leave(); }
  // Save the result at the whistle. Closing the tab during awards or film
  // must not make someone play a completed promotion match a second time.
  settleOfficial(g,won) {
    if(!g.o.saga||g.settled||!g.m.over)return;
    const S=this.S;
    g.settled=true;
    // Save the ending alongside the result. If the page closes on the
    // score screen it can still be seen from the career journal.
    const remember=o=>this.io.encore?.remember?.(o,false);
    if(g.o.route){
      recordDay(this,g,won);
    }else if(g.o.fixture){
      if(this.season.record(g)&&!this.season.d.interview)remember(epilogueSeason(this.season));
    }else if(g.o.defend){
      remember({kind:'defend',ch:Math.min(6,S.ch),mate:S.partner,won});
    }else if(!this.done&&promoted(S)&&S.st===3&&this.C.rival===g.away){
      const ch=S.ch;
      remember({kind:won?'win':'loss',ch,retried:S.lost>0,won,mate:S.partner,
        court:won&&ch===5?'beach':'hall'});
      if(won){queueFinal(this,g,won);S.ch++;S.st=S.ch>=7?9:0;S.lost=0;}
      else S.lost++;
    }
    this.spend(g.breath());this.io.save.put();
  }
  seasonHub(tab,notice){seasonHub(this,tab,notice);}
  async seasonGame(options){
    const W=this.io.world;
    this.keep();
    const old=this.away();
    let result;
    try{
      const sta=Object.fromEntries(HOME.map(k=>[k,this.sta(k)]));
      result=await this.io.league(this.season.awayId,{...options,sta});
      if(result.quit&&result.sta)this.spend(result.sta);
      if(!result.quit&&!this.season.d.interview&&this.season.d.last)
        await this.io.encore?.play(epilogueSeason(this.season));
    }finally{
      W.back(old);this.resume();this.keep();
      this.seasonHub('home',!result||result.failed?'球賽載入失敗，賽程已保留。請再試一次。':null);
    }
  }
  // the real thing, six against six
  async official(accepted=false) {
    if(!promoted(this.S))return this.routeHub();
    if(this.S.road&&!accepted)return startRank(this);
    const S = this.S, C = this.C, W = this.io.world, { film, league } = this.io;
    const ch=S.ch,retried=S.lost>0; this.keep(); S.at = [10, -2.6]; const L = this.away(); if (S.ch === 0 && !S.op) { S.op = 1; await film('open'); } const r = await league(C.rival, { saga: 1, qualifier:S.road?lineUp(S,this.io.save.d.six||TEAMS.gale.six):null, final: C.final, scout: (S.info[S.ch] || []).length, rank: this.rank, sta: Object.fromEntries(HOME.map(k => [k, this.sta(k)])) }); if (r.quit) this.spend(r.sta); let after = null; if (r.quit) { W.back(L); W.hero.p.x = 10; W.hero.p.z = -2.6; return this.resume(); }
    if (r.won) { await film(C.film,{chapter:true}); after = C.win; } else after = C.lose;
    W.back(L); W.us.forEach((w, i) => { w.p.x = 10 + (i ? i === 1 ? -.9 : .9 : 0); w.p.z = -2.6 + (i ? .9 : 0); W.rest(w, 0); }); this.resume(); W.mode = 'talk';
    if (r.won) { const cap = TEAMS[C.rival].cap, g = { id: 'cap', kind: 'talk', team: C.rival, keys: [cap], at: [10, -4.6], yaw: 0 }; g.d = 1; W.cast.set('cap', g); g.L = null; await W.wake(g); W.mode = 'talk'; if (g.L) await W.say(after, g); W.send(g); this.news(`第 ${this.rank} 名！`); this.io.snd.fanfare?.(true); this.refresh();
      if(this.done)await W.say(this.cast3(AFTER));
      await this.outro('win',{ch,retried,won:true,court:ch===5?'beach':'hall'});
      await playQueue(this);
      if(!this.done)await this.begin();
    }else{
      await W.say(this.cast3(after));
      await this.outro('loss',{ch,retried,won:false});this.refresh();
    }
  }
  async lift(to, yaw) { const W = this.io.world; this.io.snd.go?.(); await this.io.wipe(() => { W.hero.p.x = to[0]; W.hero.p.z = to[1] + .8; W.rest(W.hero, yaw); W.cut = true; W.calm = 1.5; W.area = ''; }); this.refresh(); }
  async transfer(to){
    const W=this.io.world, next=this.departure;this.departure=null;
    W.stopGuide();W.mode='note';W.ui();
    await this.lift(to,0);W.mode='walk';W.ui();this.keep();
    if(next)this.navigate(next);
  }
  on_lift(){return this.transfer([LIFT[0],LIFT[1]+.5]);}
  on_liftB(){return this.transfer([OFFICE[0],OFFICE[1]+1.2]);}

  // ---------- travel and player book ----------
  mainStop(){
    if(this.done||trialDue(this.S)||this.S.st>=3)return 'hall';
    return this.S.st===1&&this.C.gate?'gate':'foe';
  }
  navigate(id=this.mainStop()){
    const W=this.io.world;
    if(W.mode!=='walk'||!this.S.st)return;
    this.departure=null;
    let g=W.cast.get(id);
    if(!g)return this.toast(['先完成這區的主線任務']);
    if((g.at[0]>150)!==(W.hero.p.x>150)){
      const entry=W.cast.get(W.hero.p.x>150?'liftB':'lift');
      if(!entry)return this.toast(['先完成主線，才能搭電梯']);
      this.departure=id;g=entry;
    }
    this.io.snd.tap();W.guide(g);
  }
  async travel(id){
    const W=this.io.world,area=AREAS.find(a=>a.id===id);
    if(!area||W.mode!=='walk'||this.wp||['hill','roof','beach','river','park'].includes(id)&&!this.opened.includes(id))return;
    this.wp=1;W.mode='note';W.ui();this.departure=null;
    const at=id==='work'?[-31.5,-3.4]:area.at;
    try{
      await this.lift(at,['hall','work','hill'].includes(id)?Math.PI:0);
      W.us.forEach(w=>{W.town.clear(w.p);W.rest(w);});this.keep();
    }finally{this.wp=0;W.mode='walk';W.ui();}
  }
  menu(page){present(this,page);}
  map(id){atlas(this,id);}

}
// what a street match was worth, on the page after it
export function streetPage(R, g, won, W, next) {
  const el_ = (t, c, x) => { const e = el(t, c, x); R.append(e); return e; }; R.replaceChildren(); R.classList.add('town_'); el_('h1', '', won ? '達成！' : '差一點！'); el_('div', 'big', `${g.m.score[0]} : ${g.m.score[1]}`); el_('p', '', `${g.st.G.n}　${g.st.got} / ${g.st.G.need}`); if (W.plus.length) { const q = el_('div', 'pls'); q.append(...W.plus.map(k => face(k)), el('b', '', '每人多 1 點可以學')); } reportCard(R,W.report);R.append(gainRow(W.L, W.cash)); const r = el('div', 'row'), b = el('button', 'go', '回鎮上'); b.onclick = next; r.append(b); R.append(r);
}
