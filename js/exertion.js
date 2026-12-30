// Work, perspiration, retained moisture and air movement are local to a
// player. They share the match clock, so hit-stop freezes every droplet.
const saturate = x => Math.max(0, Math.min(1, x));
function ease(x) {
  const k = saturate(x);
  return k*k*(3-2*k);
}
const effort = { jump:.11, leap:.12, serve:.12, attack:.17, recv:.11, block:.09, set:.045, shank:.08 };
export class Exertion {
  constructor(seed) {
    this.phase = seed * 6.283;
    this.clock = this.heat = this.film = this.wet = this.force = this.age = 0;
    this.cycle = this.phase;
    this.lift = this.exhale = 0;
    this.released = Infinity;
    this.air = { x:0, y:0, z:0, strike:0 };
  }
  contact(e, left) {
    if (!effort[e.type]) return;
    if(['serve','attack','recv','shank','set'].includes(e.type)){
      const a=e.p?.act;
      this.touch={type:e.type,at:this.clock,tip:e.tip,speed:e.speed||0,
        power:saturate((e.speed||0)/36+.36*(e.charge||0)),
        side:e.pos && e.p ? Math.sign((e.pos.x-e.p.x)*Math.cos(e.p.yaw)-(e.pos.z-e.p.z)*Math.sin(e.p.yaw))||0 : 0,
        low:a?.how==='bump'||a?.how==='setlow',dive:e.dive||a?.how==='lunge',
        fast:e.T<.46,clean:e.grade==='p'||e.grade==='g'};
    }
    const strength = e.tip ? .19 : e.type==='set' ? .22 :
      e.type==='leap'||e.type==='jump' ? .44 :
      saturate(.15 + (e.speed || 13)/41 + .28*(e.charge||0) + (e.dive ? .22 : 0));
    this.heat = saturate(this.heat + effort[e.type]*(.54+.97*strength));
    if (e.type==='serve' || (e.type==='attack' && !e.tip)) {
      this.released = 0;
      this.full = this.lift;
      this.duration = (e.type==='serve' ? 1.04 : .66) + .33*(e.charge||0);
    }
    this.force = strength;
    this.age = 0;
    this.side = left ? -1 : 1;
  }
  breathe(p,m,dt) {
    // Follow each player's work rate, independently of shirt drying time.
    const hot = .60*this.heat+.40*this.film;
    this.cycle += dt*6.283*(.247+.029*Math.sin(this.phase)+.41*hot);
    const a = this.cycle + .17*Math.sin(this.cycle);
    let lift = -Math.cos(a)*(.25+.68*hot);
    let out = ease((hot-.16)/.53)*(.17+.79*Math.max(0,-Math.sin(a)));
    const serve = p===m.server;
    if (serve && m.state==='serveWait') {
      // One preparatory breath after arriving at the line. A player who
      // waits longer resumes her individual routine, without holding forever.
      const t = m.t-m.stT;
      const draw = ease(t/.82)*(1-ease((t-1.14)/1.18));
      lift += (1-lift)*draw;
      out *= 1-draw;
    }
    if (this.released < this.duration) {
      const f = (this.released+=dt)/this.duration;
      const release = ease(f/.73);
      lift += (this.full*(1-release)-.78*release-lift)*(1-ease((f-.67)/.33));
      out = Math.max(out,ease(f/.12)*(1-ease((f-.48)/.52)));
    } else if (serve && m.state==='toss' && p.act?.k==='serve') {
      // Also works with an immediate press. Capture the current lung
      // volume to avoid a pop when the player interrupts an idle animation.
      if (this.toss!==p.act) {
        this.toss=p.act;
        this.start=this.lift;
      }
      const draw=ease((m.t-p.act.t0)/.61);
      lift=this.start+(1+.17*(m.hit?.gather||0)-this.start)*draw;
      out=0;
    }
    this.lift=lift;
    this.exhale=out;
  }
  step(p, m, dt, out) {
    if (!(dt>0)) return this.air;
    const playing = p.on && !m.hold && (m.state==='toss'||m.state==='pass'||m.state==='set');
    const run = Math.min(1,Math.hypot(p.vx||0,p.vz||0)/6);
    const work = playing ? .014 + run*.091 + (p.air ? .081 : 0) : 0;
    this.clock += dt;
    this.heat = saturate(this.heat*Math.exp(-dt*(playing ? .044 : .22)) + work*dt);
    this.film += (this.heat-this.film)*(1-Math.exp(-dt*(this.heat>this.film ? 1.16 : .19)));
    // Knit wicks moisture across the seams, drying more slowly than skin.
    this.wet += (saturate((this.film-.10)*1.4)-this.wet)*(1-Math.exp(-dt*(this.film>this.wet ? .51 : .062)));
    out.set(this.film,this.wet,this.clock+this.phase);
    this.breathe(p,m,dt);
    this.age += dt;
    const t = this.clock, phase = this.phase + (p.x||0)*.14 + (p.z||0)*.09;
    const pulse = this.age<.53 ? Math.sin(this.age*13.5)*Math.exp(-6*this.age)*this.force : 0;
    const flow = this.air, facing = p.s || 1;
    flow.x = .46*Math.sin(1.75*t+phase) + .58*Math.sin(t*.97) + pulse*(this.side||1)*facing*11;
    flow.y = .29*Math.sin(t*2.04+phase) + Math.max(0,pulse)*7;
    flow.z = .40*Math.cos(t*1.38+phase) + pulse*facing*8;
    flow.strike = Math.abs(pulse);
    return flow;
  }
}

// Only a direct, confirmed drive can load the receiver. An AI attacker
// has no charge button, so use the speed she actually put into the ball.
// A reach after a stuff or a grazed block belongs to that deflection.
export function driveLoad(e,strike) {
  if(e.type!=='recv' || e.serve || strike?.type!=='attack' || strike.kind!=='spike' ||
      strike.tip || strike.p.team===e.p.team || e.speed<=14 ||
      !['plat','sit','dive'].includes(e.style))return 0;
  const charged=ease(((strike.charge||0)-.08)/.92);
  const pace=ease((e.speed-16)/9);
  return Math.max(pace,charged*ease((e.speed-14)/4),e.special ? .85*ease((e.speed-14)/5) : 0);
}

// The ball loses speed first. The hips yield slightly later and start
// the drive up before the forearms extend. This is one continuous motion
// across the existing impact stop and the first frames of the pass.
function underLoad(a,S,m,hit,d,lead,signature) {
  const k=hit.load, u=d>0 ? 1 : saturate((m.rt-hit.rt)/hit.hold);
  const strain=(.45+.55*k)*(1-.18*hit.brace);
  const bend=strain*ease(u/.49)*(1-ease((u-.57)/.43));
  const arms=strain*ease(u/.32)*(1-ease((u-.64)/.36));
  const lift=ease((u-.68)/.32)*ease(d/.076)*(1-ease((d-.085)/.138));
  const drive=lift*(.44+.56*k);
  const jaw=ease(u/.24)*(1-ease((u-.82)/.28+d/.123));
  const blink=ease(u/.25)*(1-ease((u-.43)/.51));
  const up=ease((u-.58)/.40)*(1-ease((d-.15)/.155));
  const recover=1-ease((d-.16)/.18);
  const loud=['roar','yah','kiai'].includes(signature?.release);
  const grit=signature?.release==='grit';
  const effort=jaw*strain, pain=blink*strain;
  const lid=blink*(.55+.42*strain);
  a.wince=effort;
  a.load={
    bend,arms,drive,lead,tuck:strain*ease(u/.39)*(1-ease((u-.56)/.4)),
    press:(.64+.36*k)*(.36+.64*ease(u/.19))*(1-.78*ease((u-.59)/.45))
  };
  // Effort peaks while the ball is still on the sleeves. Open the eyes
  // on the upward drive; keep tracking the pass through the exhalation.
  a.digFace={
    BRW_Angry:.62*recover+.25*effort, BRW_Close:.4*recover+.64*effort,
    BRW_InUp:.84*pain, BRW_Up:.50*up, EYE_Angry:.32*recover, EYE_Sorrow:.42*pain,
    EYE_Surprised:.41*up, EYE_Close:[lid*(1-.27*lead),lid*(1+.27*lead)],
    CHEEK:.48*effort, MTH_I:(grit ? .94 : .76)*effort, MTH_Angry:.67*effort,
    MTH_Side:.32*lead*effort, MTH_U:loud?0:.53*up, MTH_A:(loud ? .71 : .27)*up,
    JAW:.19*effort+(loud ? .49 : .26)*up, ep:[1-.14*effort-.07*up,.99,1,0],
    fx:[.36*effort,0,0,.21*recover+.79*effort]
  };
}

// A dig has two clocks. Anticipation follows the predicted time to the
// platform. Recoil only starts on a confirmed touch, even if the next
// action has already been assigned. All offsets are in the player's frame.
export function readDig(a,t,S,m,signature) {
  const p=a.p, act=p.act, hit=a.impact;
  a.wince=0;
  a.digFace=null;
  a.load=null;
  if(hit && (t<hit.t || t-hit.t>.51 || p.air || m.state==='point')) a.impact=null;
  if(!a.impact && (p.air || act.k!=='recv' || act.none || !act.p ||
    m.dig?.b?.p!==p || m.state==='point' || act.style==='leave' || !(t<act.tc && act.tc-t<.32)))return;
  const recent=a.impact;
  const d=recent ? t-recent.t : t-act.tc;
  const power=recent ? recent.strength : ease((m.dig.spd-13)/12);
  if(!power)return;
  const dir=recent ? recent.side : a.side(act.p);
  const lead=Math.max(-1,Math.min(1,dir/.36));
  if(recent?.load) {
    if(d<.34 && !S.solo && !S.exchange && !S.hold && !S.cp && !S.kick &&
        !S.missedDig && m.lastTouch===p && !m.hold)
      underLoad(a,S,m,recent,d,lead,signature);
    return;
  }
  const skill=a.defence;
  const loud=['roar','yah','kiai'].includes(signature?.release);
  const clenched=signature?.release==='grit';
  // Experienced defenders release the shoulders a little sooner.
  const clock=d*(1+.24*skill);
  const gather=ease((d+.32)/.215)*(1-ease((d+.065)/.135));
  if(recent) {
    const flinch=power*ease(clock/.067)*(1-ease((clock-.100)/.162));
    a.wince=flinch;
    // Arms stay on their original solution until the ball separates.
    // The collar yields, the chin follows, then the spine unwinds.
    if(d>.038 && !S.solo && !S.exchange && !S.hold && !S.cp) {
      const low=recent.low;
      const size=power*(low ? .36 : 1);
      const give=size*ease((clock-.047)/.075)*(1-ease((clock-.14)/.166));
      const returnUp=size*ease((clock-.179)/.113)*(1-ease((clock-.30)/.16));
      const tuck=size*ease((clock-.075)/.077)*(1-ease((clock-.17)/.144));
      const rebound=10*give-4*returnUp;
      (S.add??=[]).push([2,-rebound,lead*4*give],[4,11*tuck-3*returnUp,-lead*5*tuck],
        [6,0,(7+lead*3)*give],[13,0,(-7+lead*3)*give]);
      if(!low && act.k!=='set')a.c.hip.y-=a.s*.042*give;
    }
  } else if(act.style==='plat' && !S.solo) {
    const brace=gather*power*(1-ease((d+.15)/.10));
    S.pitch+=5*brace;
    (S.add??=[]).push([4,-4*brace],[6,0,4*brace],[13,0,-4*brace]);
  }
  if(clock>.395)return;
  // One lid takes the brunt of an off-centre ball. The other eye
  // stays on the pass as she draws breath and looks up at the setter.
  const grip=(.53+.47*power)*gather;
  const pain=a.wince, look=ease((clock-.123)/.116)*(1-ease((clock-.314)/.081));
  const jaw=((clenched ? .74 : .43)+.24*(1-skill))*pain;
  const breath=look*(.32+.23*power);
  const squeeze=(.82-.12*skill)*pain;
  a.digFace={
    BRW_Angry:.36+.36*grip, BRW_Close:.31+.29*grip+.59*pain,
    BRW_InUp:.84*pain, BRW_Up:.32*look, EYE_Angry:.32*grip,
    EYE_Sorrow:.39*pain, EYE_Surprised:.50*look+.20*grip,
    EYE_Close:[squeeze*(1-.39*lead),squeeze*(1+.39*lead)],
    CHEEK:.47*pain, MTH_I:jaw+.28*grip, MTH_Angry:.47*pain,
    MTH_Side:.27*lead*pain, MTH_U:loud ? 0 : breath, MTH_A:(loud ? .69 : .22)*look,
    JAW:.1*pain+(loud ? .57 : .29)*look, ep:[1-.165*grip-.058*look,.98,1,0],
    fx:[.29*pain,0,0,.55*grip+.75*pain]
  };
}

// Keep the decision strictly local to the play. Before a touch only
// timing, travel, effort and the incoming ball are public. A release may
// then reflect the actual pass or hit, even after a new act was assigned.
export function courtExpression(rig,t,cue) {
  const {p,m,S,effort,sw}=rig;
  if(!p.on || rig.force || S.missedDig || S.solo || S.exchange || S.cp ||
      !['pass','set','toss'].includes(m?.state))return;
  const a=p.air && rig.airA || p.act, e=effort?.touch;
  const age=e ? effort.clock-e.at : Infinity;
  const recent=age>=0 && age<.375;
  if(!recent && (a.whiff || a.none!=null || a.decoy || a.style==='leave'))return;
  const kind=recent ? e.type : a.k==='hit'?'attack':a.k==='recv'?'recv':a.k;
  const hit=kind==='attack'||kind==='serve', dig=kind==='recv'||kind==='shank';
  if(!hit && !dig && kind!=='set')return;
  const d=recent ? age : hit && sw ? sw.d : t-a.tc;
  if(!recent && !(d>-.44 && d<=0))return;
  const rise=(start,end)=>ease((d-start)/(end-start));
  const inPlay=rise(-.44,-.27)*(1-rise(.21,.375));
  const track=1-rise(-.25,-.065), brace=rise(-.28,-.07)*(1-rise(.006,.12));
  const out=recent ? rise(0,.085) : 0;
  const side=cue.rake, asym=(v,s)=>[v*(1-s),v*(1+s)];
  const loud=['roar','kiai','yah'].includes(cue.release);
  const breath=effort?.heat||0;
  const lead=recent ? e.side : side;
  const base={mix:inPlay,ep:[1-.10*brace,.98,1+.08*track,0]};
  if(hit){
    const soft=recent && e.tip;
    const power=recent ? e.power : saturate(sw?.charge||a.charge||0);
    const drive=soft ? .10 : .51+.49*power;
    const shout=(recent ? rise(0,.058) : 0)*(1-rise(.105,.34))*drive;
    const open=shout*(loud ? .98 : cue.release==='grit' ? .36 : .68);
    const jaw=brace*(soft ? .10 : .51+.33*drive);
    return {...base,phase:recent ? soft?'place':'strike':'load',
      BRW_Angry:asym(.33+.54*jaw+.42*shout,side*.16),BRW_Close:.18+.58*jaw+.35*shout,
      BRW_Up:.37*track+.36*out*(1-shout), EYE_Angry:.51*jaw+.23*shout,
      EYE_Surprised:.34*track+.32*out*(1-shout),EYE_Close:asym(.09*jaw+.19*shout,side*.31),
      MTH_I:.73*jaw, MTH_Small:soft?.46:.17*brace, MTH_A:.29*track+open,
      MTH_U:out*(soft?.28:.26*(1-shout)),MTH_Wide:.42*shout+.26*jaw,
      MTH_Side:.18*side*jaw,JAW:.18*track+open+.20*breath*out,CHEEK:.35*shout};
  }
  if(dig){
    const stretch=recent ? e.dive : a.style==='dive'||a.how==='lunge';
    const speed=recent ? e.speed : m.dig?.spd||0;
    const hard=ease((speed-13)/12);
    const danger=stretch ? .94 : .14+.56*hard;
    const failed=kind==='shank';
    const chase=out*(failed ? 1 : .34+.47*danger);
    return {...base,phase:recent ? failed?'deflect':'follow':stretch?'reach':'read',
      BRW_Up:.31*track+.58*chase, BRW_InUp:failed?.80*out:.25*danger,
      BRW_Close:.15+(.22+.43*danger)*brace, BRW_Angry:asym(.22+.46*brace,lead*.29),
      EYE_Angry:brace*(.19+.23*danger), EYE_Surprised:track*(.19+.51*danger)+.62*chase,
      EYE_Close:asym(.10*brace*hard,lead*.32),MTH_I:brace*(.17+.55*danger),
      MTH_O:failed?.72*out:.12*track,MTH_A:danger*.49*track+chase*(failed?.1:.51),
      JAW:.32*track*danger+.45*chase, MTH_Side:lead*brace*.17};
  }
  // A scramble below the shoulders is different from a settled overhead
  // pass. Don't use the set plan, future hitter, or destination here.
  const low=recent ? e.low : a.how==='bump'||a.how==='setlow';
  const rush=low ? 1 : ease((Math.hypot(p.vx||0,p.vz||0)-1.4)/3.6);
  const quick=recent && e.fast;
  const read=track*(.48+.4*rush)+out*(quick?.68:.38);
  return {...base,phase:recent ? quick?'quick':'send':low?'scramble':'locate',
    BRW_Up:asym(.76*read+.14*brace,side*.29),BRW_Close:brace*(.28+.23*rush),
    BRW_InUp:.55*rush,BRW_Angry:.36*brace,EYE_Surprised:.73*read+.20*rush,
    EYE_Angry:.19*brace,EYE_Close:.04*brace,MTH_Small:.32*brace,
    MTH_I:.36*brace*rush,MTH_O:track*(.17+.32*rush),MTH_U:out*(quick?.20:.49),
    MTH_A:.21*read+.34*rush*out, JAW:.22*read+.23*out*(rush+breath),
    MTH_Fun:recent && !low && e.clean?.25*out:0};
}
