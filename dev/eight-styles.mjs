// Real rallies, both halves. Settle a timeout as the bench does.
import assert from 'node:assert/strict';
import { Match } from '../js/sim.js';
import { TEAMS, PLAYERS } from '../js/config.js';
const games=+(process.argv[2]||3), ids=Object.keys(TEAMS);
assert.equal(ids.length,8);
const summary={};
for (const id of ids) {
  const club=TEAMS[id], roster=[...club.six,club.libero,...club.bench||[]];
  assert.equal(new Set(roster).size,roster.length);
  assert.equal(new Set(roster.map(k=>PLAYERS[k].no)).size,roster.length);
  const s=summary[id]={wins:0,points:0,toss:0,jump:0,short:0,long:0,sets:0,L:0,Q:0,R:0,P:0,D:0,pins:0,line:0,digs:0};
  for (const away of ids) if(id!==away) for(let n=0;n<games;n++) {
    const m=new Match({home:id,away,human:null,seed:220+n*89+ids.indexOf(away)*31,target:11,cap:17});
    m.pauseLen=.07;
    let tick=0;
    while(!m.over && tick++<100000){
      if(m.state==='timeout') m.resume();
      m.update(1/60);
      for (const e of m.ev) if(e.p?.team===0){
        if(e.type==='toss'){ s.toss++; s.jump+=+(e.style==='jump'); }
        if(e.type==='serve'){
          assert(Number.isFinite(e.target.x+e.target.z));
          s.short+=+(Math.abs(e.target.z)<5.15);
          s.long+=+(Math.abs(e.target.z)>6.89);
        }
        if(e.type==='set') {
          assert('LQRPD'.includes(e.k));
          s.sets++;s[e.k]++;
          if(e.to)assert.notEqual(e.to.key,club.libero);
        }
        if(e.type==='attack' && !e.tip && Math.abs(e.pos.x)>1.75) {
          s.pins++;s.line+=+(Math.abs(e.target.x-e.pos.x)<1.48);
        }
        if(e.type==='recv' && !e.serve)s.digs++;
      }
      m.ev.length=0;
      assert(Number.isFinite(m.ball.x+m.ball.y+m.ball.z));
    }
    assert(m.over,[id,away,m.state,n].join(' '));
    s.points+=m.score[0];
    s.wins+=+(m.score[0]>m.score[1]);
  }
  console.log(id,JSON.stringify(s));
}
// Observe the chosen route after all the AI's feasibility checks and the
// receiver's counter-adjustments. No forced set, token or style injection.
if(games>=3){
  const {tide,beat,pine,flare,bolt}=summary;
  assert(tide.P>tide.sets*.22,'missing back-row follow-up');
  assert(beat.D>beat.sets*.05,'setter rarely exploits a gap');
  assert(bolt.Q>bolt.sets*.20,'middle tempo disappeared');
  assert(pine.R>pine.sets*.32 && pine.line>pine.pins*.33,'no right-side line threat');
  assert(flare.jump<flare.toss*.45 && flare.long>flare.toss*.20 && flare.short>flare.toss*.20,
    'serve should change depth, usually floating');
}
