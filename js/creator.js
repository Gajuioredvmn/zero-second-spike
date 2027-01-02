// The first page, the page where the player makes her own player, and the page where she signs for a team. All three are played out in the town itself, in front of the hall: what one chooses is there at once.
import { PLAYERS, TEAMS } from './config.js';
import { SKINS, HAIRS, EYES, BANDS, STYLES, FACES, SPOTS, NATURES, CLUBS, fresh, dress, dressLook, applyPersona, motions, voices, randomName } from './career.js';
import { cleanParts } from './appearance.js';
import { cleanEdit, dialLimits, contourButtons, GROUPS, SUPPORT_NOTE } from './sculpt.js';
import { tools, note, personalize, slider } from './atelier.js';
import { lookOf } from './looks.js';
import { Fitting } from './fitting.js';
import { face } from './faces.js';

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const BUILD = ['纖細', '標準', '結實'], TABS = [['face', '五官'], ['hair', '髮型'], ['body', '身材'], ['motion','動作'], ['voice','語音'], ['play', '打法'], ['name', '名字']];
const BARS = [['pow', '力量'], ['jump', '彈跳'], ['spd', '速度'], ['rec', '接球'], ['blk', '攔網'], ['srv', '發球']];

export function readDraft(base,raw) {
  if(!raw||typeof raw!=='object')return {...base};
  const copy={...base,sculpt:cleanEdit(raw.sculpt)};
  const parts=cleanParts(raw.parts);
  if(Object.keys(parts).length)copy.parts=parts;
  if(motions.includes(raw.motion))copy.motion=raw.motion;
  if(voices.includes(raw.voice))copy.voice=raw.voice;
  const sizes={skin:SKINS.length,hair:HAIRS.length,eye:EYES.length,band:BANDS.length,
    style:STYLES.length,face:FACES.length,nature:NATURES.length,build:3};
  for(const k in sizes) if(Number.isInteger(raw[k]) && raw[k]>=0 && raw[k]<sizes[k])copy[k]=raw[k];
  if(Number.isInteger(raw.h) && raw.h>=158 && raw.h<=192)copy.h=raw.h;
  if(Number.isInteger(raw.no) && raw.no>=1 && raw.no<=20)copy.no=raw.no;
  if(typeof raw.spot==='string' && Object.hasOwn(SPOTS,raw.spot))copy.spot=raw.spot;
  if(typeof raw.name==='string')copy.name=raw.name.replace(/[\s<>&"']/g,'').slice(0,4)||base.name;
  return copy;
}

export class Creator {
  constructor(io) { this.io=io;this.version=0; }
  open(me,exit=null,draftOnly=false){
    this.me=readDraft(fresh(),me);
    this.draftOnly=draftOnly;
    this.signed=!!exit&&!draftOnly;
    if(this.signed)this.me={...me,...this.me};
    this.preview=new Fitting(this);
    this.original=structuredClone(this.me);this.exit=exit;this.history=[];this.pos=-1;
    this.tab='face';this.part='face';this.team='gale';this.stage='make';
    this.locked={};this.mesh='';this.temp=false;
    const W=this.io.world();
    W.fitYaw=0;W.fitZoom=1.10;W.mode='make';W.cut=true;W.rest(W.hero,W.hero.p.yaw);
    this.remember();this.io.show('make');this.draw();this.look();this.fit();
  }
  remember(){
    const key=JSON.stringify(this.me);
    if(this.history[this.pos]===key)return;
    this.history.splice(++this.pos);this.history.push(key);
    if(this.history.length>70){this.history.shift();this.pos--;}
    this.historyState();
    if(!this.exit && !this.io.draft(this.me))note(this,'無法自動儲存草稿，請複製造型碼');
  }
  historyState(){
    if(this.prevBtn)this.prevBtn.disabled=this.pos<1;
    if(this.nextBtn)this.nextBtn.disabled=this.pos===this.history.length-1;
  }
  travel(d){
    if(!this.history[this.pos+d])return;
    this.io.snd.tap();this.me=JSON.parse(this.history[this.pos+=d]);
    if(!this.exit)this.io.draft(this.me);
    this.fit();this.draw(true);
  }
  compare(on){
    if(this.temp===on)return;
    this.temp=on;this.fit();
    if(on)this.io.$('make').classList.add('acComparing');
    else this.io.$('make').classList.remove('acComparing');
  }
  // Most edits can update existing vertices/uniforms, even mid-drag. Only a
  // new haircut, build or kit requires geometry. Discard stale async loads.
  fit(drag=false){
    const m=this.temp?this.original:this.me;
    if(this.signed){dressLook(m);applyPersona(m);}else dress(m);
    const W=this.io.world(),key=[this.team,m.style,m.no,m.build,m.h,m.spot].join('/');
    this.preview.sync(m);
    if(this.want!==key){this.want=key;this.version++;}
    if(this.mesh===key&&W.hero){
      // An unsigned draft is dressed into a fresh descriptor on each edit.
      // A refit keeps the same actor, including its references to that descriptor.
      if(!this.signed)W.hero.p.d=W.hero.p.d0=PLAYERS.me;
      W.hero.c.refit(lookOf('me'),drag);
      this.preview.attach(W.hero);
      return;
    }
    if(this.building===this.version)return;
    const v=this.building=this.version;
    this.ready=this.io.remake(this.team,()=>v===this.version).then(()=>{
      if(v!==this.version||!W.hero)return;
      this.mesh=key;W.hero.c.refit(lookOf('me'));
      this.preview.attach(W.hero);
    }).catch(e=>{
      if(v===this.version){this.building=null;note(this,'無法載入造型，請重新選擇');}
      console.warn('creator',e);
    });
  }
  finish(){this.fit();this.remember();}
  dial(k,n){
    const s={...this.me.sculpt};
    if(n)s[k]=n;else delete s[k];
    this.me.sculpt=s;this.fit(true);
  }
  look(){
    const w=this.io.world();
    this.preview.tab(this.stage==='team'?'team':this.tab);
    if((this.tab==='body'||this.tab==='motion')&&this.stage!=='team'){
      if(w.view!=='frame'){w.fitYaw=0;w.fitZoom=1;w.cut=true;}
      w.view='frame';return;
    }
    if(w.view==='frame'){w.fitYaw=0;w.fitZoom=1.1;w.cut=true;}
    w.view=this.stage==='team'?'team':['face','hair','voice'].includes(this.tab)?'face':'make';
  }
  set(k,v){
    const s={...this.me.sculpt},tone={eye:'eyeTone',hair:'hairTone',skin:'skinTone'}[k];
    if(!s[tone]&&this.me[k]===v)return;
    if(tone)delete s[tone];this.update({...this.me,[k]:v,sculpt:s});
  }
  update(m){
    this.io.snd.tap();this.me=m;this.finish();this.draw(true);
  }
  async thumbnail(){
    await this.ready;
    return this.io.thumbnail();
  }
  async leave(save){
    if(this.leaving)return;
    this.leaving=true;
    const w=this.io.world(),root=this.io.$('make');
    root.inert=true;this.preview.tab(null);
    try{
      this.temp=false;
      if(this.exit){
        if(!save)this.me=this.original;
        this.fit();await this.ready;
        if(this.mesh!==this.want){this.fit();await this.ready;}
        if(this.mesh!==this.want&&save)throw Error('model');
        if(save){
          if(this.draftOnly)this.io.saveDraft(this.me);
          else await this.io.saveLook(this.me);
        }
        w.mode='walk';w.view=null;w.cut=true;w.io.outfit?.(w.hero);
        this.exit();
      }else{
        this.version++;w.mode='walk';
        if(save)this.io.done({...this.me,team:this.team});
        else this.io.back();
      }
    }catch(e){this.look();note(this,'無法儲存，請保留造型碼再試');console.warn('creator save',e);}
    finally{root.inert=false;this.leaving=false;}
  }
  draw(keep=false) {
    const {$,snd}=this.io,R=$('make'),old=R.querySelector('.mkB')?.scrollTop||0,me=this.me;
    this.stage='make';
    const top=el('div','mkT');top.append(el('h2','',this.draftOnly?'捏臉':this.signed?'我的球員':'創造球員'));
    const P=el('div','mkP'),tabs=el('div','mkS'),B=el('div','mkB');
    for(const [id,n] of (this.signed?TABS.slice(0,5):TABS)){
      const b=el('button',this.tab===id?'on':'',n);
      b.dataset.tab=id;b.setAttribute('aria-pressed',String(this.tab===id));
      b.onclick=()=>{if(this.tab===id)return;this.tab=id;snd.card(.5);this.look();this.draw();};
      tabs.append(b);
    }
    P.append(tabs,B);
    const h=t=>B.append(el('h4','',t));
    if(this.tab==='face'||this.tab==='hair')personalize(this,P,B);
    if(this.tab==='body'){
      const more=el('button','mkFine','身形細調與動作預覽');
      more.onclick=()=>{snd.tap();this.io.studio('kit');};B.append(more);
      for(const [k,label] of GROUPS.find(([id])=>id==='kit')[2]){
        if(k==='contour'){
          h('胸型');
          B.append(contourButtons(me.sculpt?.contour,n=>{
            snd.tap();this.dial(k,n);this.finish();
          }));
          continue;
        }
        if(k==='size')h('上身與支撐');
        if(k==='waist')h('腰臀與腿部');
        slider(this,B,k,label,me.sculpt?.[k]||0,v=>this.dial(k,v),...dialLimits(k));
        if(k==='tension')B.append(el('p','gearNote',SUPPORT_NOTE));
      }
    }
    // Height and build affect ratings, so a signed player can tailor
    // her appearance without changing the contract or her attributes.
    if(this.tab==='body'&&!this.signed){
      h('身高');
      const r=el('div','mkR'),i=el('input'),v=el('b','',me.h+' 公分');
      Object.assign(i,{type:'range',min:158,max:192,value:me.h});
      i.setAttribute('aria-label','身高');
      i.oninput=()=>{me.h=+i.value;v.textContent=me.h+' 公分';};
      i.onchange=()=>{this.finish();this.draw(true);};
      r.append(i,v);B.append(r);
      h('體格');
      const s=el('div','mkG');
      BUILD.forEach((n,j)=>{
        const b=el('button',me.build===j?'on':'',n);
        b.onclick=()=>this.set('build',j);s.append(b);
      });
      B.append(s,this.bars());
    }
    if(this.tab==='motion'||this.tab==='voice')this.preview.draw(B);
    if (this.tab === 'play') { h('位置'); const s = el('div', 'mkL'); for (const k in SPOTS) { const S = SPOTS[k], b = el('button', me.spot === k ? 'on' : ''); b.append(el('b', '', S.n), el('small', '', S.t)); b.onclick = () => this.set('spot', k); s.append(b); } B.append(s, this.bars()); h('個性'); const n = el('div', 'mkL two'); NATURES.forEach(([, a, t], i) => { const b = el('button', me.nature === i ? 'on' : ''); b.append(el('b', '', a), el('small', '', t)); b.onclick = () => this.set('nature', i); n.append(b); }); B.append(n); }
    if (this.tab === 'name') { h('名字'); const r = el('div', 'mkN'), i = el('input'); Object.assign(i, { type: 'text', maxLength: 4, value: me.name, autocomplete: 'off', enterKeyHint: 'done' }); i.setAttribute('aria-label', '名字'); i.onchange = () => { me.name = i.value.replace(/[\s<>&"']/g, '').slice(0, 4) || randomName(); i.value = me.name; this.finish(); }; const d = el('button', '', '換一個'); d.onclick = () => { snd.tap(); me.name = i.value = randomName(); this.finish(); }; r.append(i, d); B.append(r); h('背號'); const g = el('div', 'mkO'); for (let n = 1; n <= 20; n++) { const b = el('button', me.no === n ? 'on' : '', n); b.onclick = () => this.set('no', n); g.append(b); } B.append(g); }
    const F=el('div','mkE'),b0=el('button','go alt',this.exit?'取消':'返回'),b1=el('button','go',this.draftOnly?'儲存草稿':this.exit?'儲存設定':'選球隊');
    b0.onclick=()=>{snd.tap();this.leave(false);};
    b1.onclick=()=>{document.activeElement?.blur?.();snd.go();if(this.exit)this.leave(true);else this.teams();};
    F.append(b0,b1);P.append(F);
    R.className='scr atelier';R.replaceChildren(top,P);tools(this,top,R);
    if(keep)B.scrollTop=old;
  }
  bars() { const p = PLAYERS.me, W = el('div', 'mkQ'); for (const [k, n] of BARS) { const r = el('span'), i = el('i'); i.style.width = Math.round(p[k] * 100) + '%'; const w = el('u'); w.append(i); r.append(el('small', '', n), w); W.append(r); } return W; }

  // ---------- which team ----------
  teams() {
    const { $, snd } = this.io, R = $('make'), ids = Object.keys(CLUBS); this.stage = 'team'; this.i = this.i || 0; this.look(); const draw = first => {
      const id = ids[this.i], T = TEAMS[id], [t, w, n] = CLUBS[id]; if (this.team !== id) { this.team = id; this.fit(); } R.className = 'scr tm'; R.style.setProperty('--c', T.col.main); R.style.setProperty('--a', T.col.acc); const top = el('div', 'mkT'); top.append(el('h2', '', '加入球隊'));
      const P = el('div', 'mkP'), hd = el('div', 'tmH'); for (const s of [-1, 1]) { const b = el('button', 'ar', s < 0 ? '◀' : '▶'); b.setAttribute('aria-label', s < 0 ? '上一隊' : '下一隊'); b.onclick = () => { this.i = (this.i + s + ids.length) % ids.length; snd.whoosh?.(.5); draw(); }; hd.append(b); } hd.insertBefore(el('h3', '', T.name), hd.lastChild); P.append(hd, el('p', 'tmG', t), el('p', 'ds', w));
      const s = el('div', 'st'); s.append(el('small', '', '戰力')); for (let i = 0; i < 5; i++) s.append(el('i', i < n ? 'on' : '')); P.append(s); const f = el('div', 'fs'), S = SPOTS[this.me.spot].i; [...T.six, T.libero].forEach((k, i) => { const c = el('span'); if (i === S) { c.className = 'me'; c.append(el('i', 'q', '我'), el('b', '', this.me.name)); } else c.append(face(k), el('b', '', PLAYERS[k].name)); f.append(c); }); P.append(f);
      const F = el('div', 'mkE'), b0 = el('button', 'go alt', '改長相'), b1 = el('button', 'go', '加入這一隊'); b0.onclick = () => { snd.tap(); this.team = 'gale'; this.fit(); this.draw(); this.look(); }; b1.onclick = () => { snd.stamp?.(4); this.leave(true); }; F.append(b0, b1); P.append(F); R.replaceChildren(top, P); if (!first) { P.classList.remove('sl'); void P.offsetWidth; P.classList.add('sl'); }
    }; draw(1);
  }
}
