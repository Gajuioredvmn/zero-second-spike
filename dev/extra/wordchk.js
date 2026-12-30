// The album uses the original shout groups, not the retired dialogue bank.
const check=await p.evaluate(async()=>{
  const sound=dev.snd,calls=sound.calls, catalog=await calls.catalog();
  sound.start();
  await sound.ctx.resume();
  const errors=[],heard=new Set();
  let groups=0,total=0;
  for(const [key,rows] of catalog){
    await calls.load(key);
    for(const [group,takes] of Object.entries(rows)){
      groups++;
      for(const take of takes){
        total++;
        const clip=calls.banks.get(take.bank);
        if(!clip?.buf || take.offset+clip.delta+take.len>clip.buf.duration+.01)
          errors.push(take.name+' outside audio');
        const lip=calls.audition(key,group), chosen=calls.last;
        if(!lip?.length || chosen.key!==key || !takes.some(q=>q.name===chosen.name))
          errors.push(key+'/'+group);
        else heard.add(chosen.name);
        calls.stopPreview();
      }
    }
  }
  return {voices:catalog.size,groups,total,played:heard.size,errors};
});
console.log(JSON.stringify(check));
if(check.errors.length || !check.total || check.played!==check.total)throw new Error('Missing original takes');
