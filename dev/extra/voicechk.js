// Exercise the game's actual court scheduler, including mobile Web Audio
// decode. Previewed takes are tested separately from in-match exclusions.
const results=await p.evaluate(async()=>{
  const {PLAYERS}=await import('./js/config.js');
  const sound=dev.snd, calls=sound.calls;
  sound.start();
  await sound.ctx.resume();
  const players=Object.keys(PLAYERS).map(key=>({key,team:key.includes('_')?1:0}));
  await calls.cast(players);
  await calls.preparePA();
  const catalog=await calls.catalog();
  const errors=[];
  let heard=0,missing=0;
  for(const who of players){
    const rows=catalog.get(who.key);
    if(!rows){
      if(sound.speak('hit',who) || calls.audition(who.key,'mine'))errors.push(who.key+' wrong voice');
      missing++;
      continue;
    }
    calls.cancelMatch(true);
    const group=Object.keys(rows)[0];
    if(!sound.speak(group,who,{v:.01}) || calls.last?.key!==who.key || !calls.last.lip.length)
      errors.push(who.key+' silent');
    else heard++;
    if(sound.speak(group,who,{v:.01}))errors.push(who.key+' overlap');
    if(sound.speak('sp',who,{v:.01}))errors.push(who.key+' retired line');
  }
  calls.cancelMatch(true);
  const announcements=players.filter(q=>calls.announcement('pa_nm_'+q.key)).length;
  return {players:players.length,recorded:catalog.size,heard,missing,announcements,errors};
});
console.log(JSON.stringify(results));
if(results.errors.length || !results.heard || results.heard!==results.recorded || !results.announcements)
  throw new Error('Incorrect court voice playback');
