// node dev/run-lanes.mjs — let the actual setter choose with real feet on court.
import assert from 'node:assert/strict';
import {Match} from '../js/sim.js';
import {swingLine} from '../js/ink7.js';
const keys=['L','R','Q','P'];
const sticks={L:[-1,0],R:[1,0],Q:[0,1],P:[0,-1]};
const mk=seed=>new Match({seed,away:['bolt','crown','iron'][seed%3],human:0,target:5,turn:seed%6});
const m=mk(341);
const front=m.court(1).filter(p=>p.front);
assert.equal(front.length,3);
const option=(p,x)=>({p,pc:{x,z:.9},ok:true,T:.95,tj:2,far:.6});
const wing=m.court(0)[2];
const pl={i:0,opt:{L:option(wing,-3.7),R:option(wing,3.7)},q:.91};
const {s}=m.routes;
const probe=x=>{
  for(const p of front){p.x=x;p.z=-.42}
  m.routes.s=s;
  return m.readSet(pl);
};
const before=[m.rng.s,m.fun.s];
assert.equal(probe(3.6),'L');
assert.equal(probe(-3.6),'R');
assert.deepEqual([m.rng.s,m.fun.s],before);
// Hold the blockers and the random draw fixed. Break down the
// pass or make the middle late and the same read should change.
const S=m.court(0)[0], mid=m.court(0)[1];
const evalSet=(q,lag,emergency=false)=>{
  const plan={i:0,S,opt:{L:option(wing,-3.5),Q:option(mid,0)},q,emergency};
  plan.opt.Q.far=lag;
  m.routes.s=s;
  for(const [j,p] of front.entries()){p.x=[-3.1,0,3.5][j];p.z=-.55}
  const k=m.readSet(plan);
  plan.suggested=k;
  assert.equal(m.setRoute(plan),k);
  m.stick.x=-1;
  assert.equal(m.setRoute(plan,m.setDirection(plan)),'L');
  m.stick.x=0;
  assert.equal(m.setRoute(plan,m.setDirection(plan)),k,'lost the read on release');
  return k;
};
assert.equal(evalSet(.91,.6),'Q');
assert.equal(evalSet(.91,1.9),'L','quick hitter will be late');
assert.equal(evalSet(.38,.6),'L');
assert.equal(evalSet(.91,.6,true),'L');
const noWindow={i:0,S,q:.82,opt:{L:option(wing,-3.5),Q:option(mid,.1)}};
noWindow.opt.Q.ok=false;
assert.equal(m.readSet(noWindow),'L','unavailable runner');
m.opt.drill='attack';
assert.equal(m.readSet(pl),'Q');
assert.equal(m.runLane(pl,'L',wing,-3.7,.68,.9,.6),undefined);

const counts=[{},{}],styles=[{},{}],travel=[[],[]],orient=new Map();
const manual=new Set(),viaStick=new Set();
let rec=0, dumps=0,repeated=0;
function play(index,mode){
  const m=mk(11174+index);
  const seen=new Map(), draws=[];
  m.pauseLen=.2;m.tmo=[0,0];
  let action, flags=0;
  for(let frame=0;!m.over && frame<15000;frame++){
    if(m.state==='serveWait'&&!m.serving)m.press('hit');
    const b=m.beat;
    if(b && !b.done && m.realLeft(b)<=0){
      if(b.kind==='set'){
        const p=m.setPlan, choices=keys.filter(k=>p.opt[k]?.ok);
        if(choices.length)assert(choices.includes(p.suggested));
        assert.equal(m.setRoute(p),p.suggested);
        assert(!p.choice);
        const k=choices[(flags++ + index)%choices.length];
        if(mode && k){
          const move=mode==='stick';
          [m.stick.x,m.stick.y]=sticks[move?k:keys[(keys.indexOf(k)+1)%4]];
          if(move){m.press('hit');viaStick.add(k)}
          else {m.pick(k);manual.add(k)}
          assert.equal(p.choice,k,'manual routing');
          m.stick.x=m.stick.y=0;
        } else if(index%4===0 && m.beatDump(p)){
          m.press('tip');assert.equal(p.choice,'D');dumps++;
        } else {
          m.press('hit');
          assert.equal(p.choice,p.suggested,'neutral route');
          rec++;
        }
      } else m.press(m.colour(b)==='b'?'tip':'hit');
    }
    m.update(1/30);
    for(const e of m.ev.splice(0)){
      if(e.type==='set')action=e.to;
      if(e.type==='attack' && action && action===e.p && keys.includes(e.opt)){
        const {team:i,act:a,key,s}=action;
        const l=swingLine(a);
        draws.push([m.rally,key,e.opt,l,e.pos.x,e.pos.z,e.kind]);
        if(mode)continue;
        counts[i][e.opt]=(counts[i][e.opt]||0)+1;
        if(l!=='none'){
          styles[i][l]=(styles[i][l]||0)+1;
          if(!orient.has(key))orient.set(key,new Set());
          orient.get(key).add(l);
        }
        if(a.lane){
          const {x,z,back}=a.lane;
          assert(Math.abs(x)<5 && z>0,'court '+key);
          if(back)assert(z>=1.98,'back row landing');
          assert.equal(a.lane,action.lastRun,'only the selected runner records the lane');
          assert.equal(a.lane.k,e.opt);
          assert(Math.abs(a.p.x*s-x)<.7);
        }
        const id=key+e.opt;
        const old=seen.get(id);
        if(old){
          const step=Math.hypot(old.x-e.pos.x,old.z-e.pos.z);
          travel[i].push(step);
          if(step<.10)repeated++;
        }
        seen.set(id,e.pos);
      }
    }
  }
  assert(m.over);
  return draws;
}
assert.deepEqual(play(2,'pick'),play(2,'pick'),'seed replay');
for(let i=0;i<9;i++)play(i);
for(let i=0;i<3;i++)for(const mode of ['pick','stick'])play(i,mode);
assert.equal(manual.size,4);
assert.equal(viaStick.size,4);
assert(rec>20 && dumps>0);
for(const i of [0,1]){
  assert.equal(Object.keys(counts[i]).length,4);
  assert(Object.keys(styles[i]).length>=5,'role silhouettes');
  const d=travel[i].sort((a,b)=>a-b);
  assert(d.length>20 && d[Math.floor(d.length/2)]>.33,'stationary attack');
}
assert(repeated<.15*(travel[0].length+travel[1].length));
assert([...orient.values()].filter(s=>s.size>1).length>=5);
console.log({counts,styles,rec,dumps,manual:[...manual],viaStick:[...viaStick],repeated,paired:travel.map(d=>d.length)});
