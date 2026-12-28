// A visual memory per match. The bench and the stands see the same event
// object, and the inset cameras can sample it without advancing a clock.
const matches=new WeakMap();
export const responseOf=m=>matches.get(m);

function keyJump(e,m) {
  const [a,b]=m.score;
  const close=Math.max(a,b)>=m.opt.target-2 && Math.abs(a-b)<=1;
  return m.matchPoint()>=0 || (e.opt!=='SV' &&
    (close || m.cross>=4 || (a+b===0 && e.grade==='p') ||
     m.hit?.aiSpecial || m.hit?.zero || (!e.p.team && m.ready())));
}

export function observe(e,m) {
  if(!m)return;
  let state=matches.get(m);
  if(!state){
    state={leader:-1,turn:0,beat:null};
    matches.set(m,state);
  }
  if(state.event===e)return state;
  state.event=e;
  // A drill awards a scalar number of points, not a match score pair.
  const [a,b]=Array.isArray(e.score) ? e.score : m.score || [0,0];
  const now=m.t || 0;
  const cue=(kind,player,team,weight=1)=>({kind,player,team,weight,at:now});
  switch(e.type){
    case 'newRally':
    case 'serveReady':
      if(!a && !b)state.leader=-1;
      else if(a!==b)state.leader=a>b?0:1;
      state.turn=a+b;
      state.beat=null;
      break;
    case 'jump':
      state.beat=keyJump(e,m)?cue('hold',e.p,e.p.team):null;
      break;
    case 'attack':
    case 'serve':
      if(e.special || e.charge>=.9 || e.zero || (e.kind==='spike' && e.speed>=28)){
        if(state.beat?.kind!=='hold')state.beat=cue('hold',e.p,e.p.team);
      }
      break;
    case 'recv':
      // A loose dig is still in play. Track the next ball before cheering.
      state.beat=e.dive || e.sw || e.special || e.brace || (!e.serve && e.speed>=16)
        ? cue('save',e.p,e.p.team,e.q<.35?.44:e.dive||e.sw?1:.76) : null;
      break;
    case 'set':
      if(state.beat?.kind==='hold')state.beat=null;
      break;
    case 'point': {
      const lead=a===b?-1:a>b?0:1;
      // A tie retains the previous leader. Do not count an opening
      // point or regaining a lead after an equaliser as a reversal.
      const flip=lead===e.win && state.leader>=0 && lead!==state.leader;
      state.beat=cue(flip?'reversal':'point',e.by,e.win);
      // A whistle or a round of high fives can arrive a frame later.
      // Keep the context of this point for the entire response.
      state.beat.brokenRun=e.brokenRun || 0;
      if(lead>=0)state.leader=lead;
      state.turn=a+b;
      break;
    }
    case 'timeout':
      state.beat=null;
      break;
  }
  return state;
}
